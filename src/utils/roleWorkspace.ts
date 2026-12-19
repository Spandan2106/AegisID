export type WorkspaceRole = "USER" | "ISSUER" | "INSTITUTION_ADMIN" | "PLATFORM_ADMIN";

export function resolveWorkspaceRole(rawRole?: string | null): WorkspaceRole {
  const r = (rawRole || "").toUpperCase();
  if (r === "SUPER_ADMIN") return "PLATFORM_ADMIN";
  if (r === "ADMIN") return "INSTITUTION_ADMIN";
  if (r === "ISSUER" || r === "VERIFIER") return "ISSUER";
  if (r === "SUPER_ADMIN" || r === "PLATFORM_ADMIN") return "PLATFORM_ADMIN";
  if (r === "ADMIN" || r === "INSTITUTION_ADMIN") return "INSTITUTION_ADMIN";
  if (r === "ISSUER" || r === "ISSUER_REVIEWER" || r === "VERIFIER" || r === "VERIFIER_AGENT") return "ISSUER";
  return "USER";
}

export function getDefaultTabForRole(rawRole?: string | null): string {
  const ws = resolveWorkspaceRole(rawRole);
  switch (ws) {
    case "PLATFORM_ADMIN":
      return "platform-overview";
    case "INSTITUTION_ADMIN":
      return "institution-overview";
    case "ISSUER":
      return "issuer-overview";
    case "USER":
    default:
      return "dashboard";
  }
}

export function getWorkspaceLabel(rawRole?: string | null): string {
  const ws = resolveWorkspaceRole(rawRole);
  switch (ws) {
    case "PLATFORM_ADMIN":
      return "Platform Admin";
    case "INSTITUTION_ADMIN":
      return "Institution Admin";
    case "ISSUER":
      return rawRole?.toUpperCase() === "VERIFIER" ? "Verification Reviewer" : "Issuer / Reviewer";
    case "USER":
    default:
      return "Document Owner";
  }
}

/* ============================================================================
   CANONICAL 10-STATE VERIFICATION LIFECYCLE
   Strictly separated from Document Status, Credential Status, and Anchor Status
============================================================================ */
export type VerificationLifecycleState =
  | "DRAFT"
  | "SUBMITTED"
  | "PENDING"
  | "AUTOMATED_CHECK"
  | "ISSUER_REVIEW"
  | "ADDITIONAL_EVIDENCE_REQUIRED"
  | "ESCALATED"
  | "VERIFIED"
  | "REJECTED"
  | "REVOKED";

export type VerificationMethodType =
  | "INSTITUTIONAL_API"
  | "DIGITAL_SIGNATURE"
  | "MANUAL_ISSUER_REVIEW";

export interface DerivedVerificationRequest {
  requestId: string;
  sourceType: "ASSET" | "IDENTITY";
  sourceId: number;
  assetCode?: string;
  applicantId: number;
  applicantName: string;
  applicantEmail?: string;
  applicantRole?: string;
  documentTitle: string;
  documentType: string;
  submissionDate: string;
  verificationMethod: VerificationMethodType;
  documentStatus: string;
  requestStatus: VerificationLifecycleState;
  credentialStatus: "ACTIVE" | "REVOKED" | "EXPIRED" | "NOT_ISSUED";
  blockchainStatus: "ANCHORED" | "NOT_ANCHORED";
  blockchainTxHash?: string | null;
  assignedReviewer: string;
  hasConflict: boolean;
  conflictReason?: string;
  relatedConflictIds: string[];
  linkedCredential?: any | null;
  linkedIdentity?: any | null;
  rawRecord: any;
}

/**
 * Derives real, non-fabricated verification request records by joining
 * existing backend /api/assets, /api/identities, /api/credentials, and /api/users data.
 *
 * CRITICAL PRINCIPLE:
 * An uploaded document WITHOUT an associated active issued credential or verified identity
 * is NEVER represented as VERIFIED — it is shown as SUBMITTED / ISSUER_REVIEW (awaiting issuer verification).
 */
export function buildVerificationRequests(params: {
  assets: any[];
  identities: any[];
  credentials: any[];
  users?: any[];
}): DerivedVerificationRequest[] {
  const { assets = [], identities = [], credentials = [], users = [] } = params;

  const userMap = new Map<number, any>();
  users.forEach((u) => userMap.set(Number(u.id), u));

  const identityByUser = new Map<number, any>();
  const identityById = new Map<number, any>();
  identities.forEach((id) => {
    identityByUser.set(Number(id.userId), id);
    identityById.set(Number(id.id), id);
  });

  const credsByIdentity = new Map<number, any[]>();
  credentials.forEach((c) => {
    const key = Number(c.identityId);
    const list = credsByIdentity.get(key) || [];
    list.push(c);
    credsByIdentity.set(key, list);
  });

  // Detect potential conflicts across documents (same normalized name or same cryptographic hash across distinct records/users)
  const assetsByFingerprint = new Map<string, any[]>();
  assets.forEach((a) => {
    const nameKey = `name:${(a.assetName || "").trim().toLowerCase()}`;
    const listByName = assetsByFingerprint.get(nameKey) || [];
    listByName.push(a);
    assetsByFingerprint.set(nameKey, listByName);

    if (a.assetHash) {
      const hashKey = `hash:${String(a.assetHash).toLowerCase()}`;
      const listByHash = assetsByFingerprint.get(hashKey) || [];
      listByHash.push(a);
      assetsByFingerprint.set(hashKey, listByHash);
    }
  });

  const requests: DerivedVerificationRequest[] = [];

  // 1. Derive verification requests for each submitted document (Digital Asset)
  assets.forEach((asset) => {
    const ownerId = Number(asset.ownerId ?? asset.userId);
    const owner = userMap.get(ownerId);
    const linkedIdentity = identityByUser.get(ownerId) || null;
    const identityCreds = linkedIdentity ? credsByIdentity.get(Number(linkedIdentity.id)) || [] : [];
    const activeCred = identityCreds.find((c) => c.status === "ACTIVE") || identityCreds[0] || null;

    // Check for conflicting submissions (never auto-reject; flag for issuer investigation)
    const nameMatches =
      assetsByFingerprint.get(`name:${(asset.assetName || "").trim().toLowerCase()}`) || [];
    const hashMatches = asset.assetHash
      ? assetsByFingerprint.get(`hash:${String(asset.assetHash).toLowerCase()}`) || []
      : [];
    const conflictingRecords = Array.from(
      new Set([...nameMatches, ...hashMatches].filter((other) => other.id !== asset.id))
    );
    const hasConflict = conflictingRecords.length > 0;
    const relatedConflictIds = conflictingRecords.map((r) => r.assetId || `REQ-DOC-${r.id}`);
    const crossAccountConflict = conflictingRecords.some(
      (r) => Number(r.ownerId ?? r.userId) !== ownerId
    );

    const credentialStatus: DerivedVerificationRequest["credentialStatus"] = activeCred
      ? (activeCred.status as "ACTIVE" | "REVOKED" | "EXPIRED")
      : "NOT_ISSUED";

    // Derive honest lifecycle status — upload alone NEVER implies verified authenticity
    let requestStatus: VerificationLifecycleState = "SUBMITTED";
    if (asset.status === "REVOKED") {
      requestStatus = "REVOKED";
    } else if (asset.status === "SUSPENDED") {
      requestStatus = "ADDITIONAL_EVIDENCE_REQUIRED";
    } else if (hasConflict && crossAccountConflict) {
      requestStatus = "ESCALATED";
    } else if (activeCred?.status === "REVOKED") {
      requestStatus = "REVOKED";
    } else if (
      linkedIdentity?.verificationStatus === "VERIFIED" &&
      activeCred?.status === "ACTIVE"
    ) {
      requestStatus = "VERIFIED";
    } else if (linkedIdentity?.verificationStatus === "REJECTED") {
      requestStatus = "REJECTED";
    } else if (asset.blockchainTxHash) {
      requestStatus = "ISSUER_REVIEW";
    } else {
      requestStatus = "PENDING";
    }

    const verificationMethod: VerificationMethodType = activeCred
      ? "DIGITAL_SIGNATURE"
      : "MANUAL_ISSUER_REVIEW";

    const issuerUser = activeCred?.issuerId ? userMap.get(Number(activeCred.issuerId)) : null;

    requests.push({
      requestId: `REQ-DOC-${asset.id}`,
      sourceType: "ASSET",
      sourceId: Number(asset.id),
      assetCode: asset.assetId || `AST-${asset.id}`,
      applicantId: ownerId,
      applicantName: owner?.fullName || `Account #${ownerId}`,
      applicantEmail: owner?.email,
      applicantRole: owner?.role,
      documentTitle: asset.assetName || `Document #${asset.id}`,
      documentType: asset.assetType || "Document",
      submissionDate: asset.createdAt || new Date().toISOString(),
      verificationMethod,
      documentStatus: asset.status === "ACTIVE" ? "UPLOADED" : asset.status || "UPLOADED",
      requestStatus,
      credentialStatus,
      blockchainStatus: asset.blockchainTxHash ? "ANCHORED" : "NOT_ANCHORED",
      blockchainTxHash: asset.blockchainTxHash || null,
      assignedReviewer: issuerUser
        ? issuerUser.fullName
        : requestStatus === "VERIFIED"
        ? "Authorized Issuer"
        : "Unassigned (Issuer Queue)",
      hasConflict,
      conflictReason: hasConflict
        ? crossAccountConflict
          ? "Matching document title or cryptographic hash submitted under another account. Manual issuer adjudication required — first upload does not establish ownership."
          : "Duplicate document submission detected for this account. Confirm whether this supersedes an earlier upload."
        : undefined,
      relatedConflictIds,
      linkedCredential: activeCred,
      linkedIdentity,
      rawRecord: asset,
    });
  });

  // 2. Derive verification requests for each Identity (DID) record
  identities.forEach((identity) => {
    const owner = userMap.get(Number(identity.userId));
    const identityCreds = credsByIdentity.get(Number(identity.id)) || [];
    const activeCred = identityCreds.find((c) => c.status === "ACTIVE") || identityCreds[0] || null;

    let requestStatus: VerificationLifecycleState = "PENDING";
    if (identity.identityStatus === "REVOKED") {
      requestStatus = "REVOKED";
    } else if (identity.identityStatus === "SUSPENDED") {
      requestStatus = "ESCALATED";
    } else if (identity.verificationStatus === "VERIFIED") {
      requestStatus = "VERIFIED";
    } else if (identity.verificationStatus === "REJECTED") {
      requestStatus = "REJECTED";
    } else {
      requestStatus = "ISSUER_REVIEW";
    }

    const issuerUser = activeCred?.issuerId ? userMap.get(Number(activeCred.issuerId)) : null;

    requests.push({
      requestId: `REQ-DID-${identity.id}`,
      sourceType: "IDENTITY",
      sourceId: Number(identity.id),
      assetCode: identity.did,
      applicantId: Number(identity.userId),
      applicantName: owner?.fullName || `Account #${identity.userId}`,
      applicantEmail: owner?.email,
      applicantRole: owner?.role,
      documentTitle: identity.did || `Identity #${identity.id}`,
      documentType: "Decentralized Identity (DID)",
      submissionDate: identity.createdAt || new Date().toISOString(),
      verificationMethod: activeCred ? "DIGITAL_SIGNATURE" : "MANUAL_ISSUER_REVIEW",
      documentStatus: identity.identityStatus || "ACTIVE",
      requestStatus,
      credentialStatus: activeCred
        ? (activeCred.status as "ACTIVE" | "REVOKED" | "EXPIRED")
        : "NOT_ISSUED",
      blockchainStatus: identity.identityHash ? "ANCHORED" : "NOT_ANCHORED",
      blockchainTxHash: activeCred?.blockchainTxHash || null,
      assignedReviewer: issuerUser
        ? issuerUser.fullName
        : requestStatus === "VERIFIED"
        ? "Authorized Issuer"
        : "Unassigned (Issuer Queue)",
      hasConflict: false,
      relatedConflictIds: [],
      linkedCredential: activeCred,
      linkedIdentity: identity,
      rawRecord: identity,
    });
  });

  return requests.sort(
    (a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime()
  );
}
