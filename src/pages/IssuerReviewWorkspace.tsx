import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { digitalAssetApi } from "../services/digitalAssetApi";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { format } from "date-fns";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileWarning,
  AlertTriangle,
  ShieldCheck,
  User,
  FileText,
  RefreshCw,
  Award,
} from "lucide-react";
import { FilePreview } from "../components/FilePreview";
import {
  PageHeader,
  SectionCard,
  StatusIndicator,
  CopyButton,
  EmptyState,
  ErrorState,
  ConfirmDialog,
  formatCategoryLabel,
  formatHash,
} from "../components/ui/EnterpriseUI";
import {
  FourLayerStatusPanel,
  VerificationTimeline,
  ConflictWarningBanner,
  HybridVerificationPanel,
  BackendIntegrationNotice,
  TimelineEvent,
} from "../components/ui/VerificationLifecycle";
import {
  buildVerificationRequests,
  DerivedVerificationRequest,
} from "../utils/roleWorkspace";

interface IssuerReviewWorkspaceProps {
  requestId?: string | null;
  onSelectRequest?: (requestId: string) => void;
  onBackToQueue?: () => void;
}

type ReviewActionType = "approve" | "reject" | "evidence" | "escalate" | null;

export function IssuerReviewWorkspace({
  requestId,
  onSelectRequest,
  onBackToQueue,
}: IssuerReviewWorkspaceProps) {
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const [assets, setAssets] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cryptoCheck, setCryptoCheck] = useState<any | null>(null);
  const [checkingCrypto, setCheckingCrypto] = useState(false);

  const [reviewerNotes, setReviewerNotes] = useState("");
  const [issueCredentialOnApprove, setIssueCredentialOnApprove] = useState(true);
  const [credentialTypeToIssue, setCredentialTypeToIssue] = useState("VerifiedDocumentCredential");
  const [evidenceChecklist, setEvidenceChecklist] = useState({
    identityConfirmed: false,
    integrityVerified: false,
    conflictInvestigated: false,
    scopeAuthorized: false,
  });

  const [pendingAction, setPendingAction] = useState<ReviewActionType>(null);
  const [submittingAction, setSubmittingAction] = useState(false);

  const isAuthorizedIssuer = ["SUPER_ADMIN", "ADMIN", "ISSUER", "VERIFIER"].includes(
    user?.role || ""
  );

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, i, c, u, o] = await Promise.all([
        api.get("/assets"),
        api.get("/identities"),
        api.get("/credentials"),
        api.get("/users").catch(() => []),
        api.get("/organizations").catch(() => []),
      ]);
      setAssets(Array.isArray(a) ? a : []);
      setIdentities(Array.isArray(i) ? i : []);
      setCredentials(Array.isArray(c) ? c : []);
      setUsers(Array.isArray(u) ? u : []);
      setOrganizations(Array.isArray(o) ? o : []);
    } catch (err: any) {
      setError(err?.message || "Failed to load verification workspace data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const requests = useMemo(
    () => buildVerificationRequests({ assets, identities, credentials, users }),
    [assets, identities, credentials, users]
  );

  const activeRequest: DerivedVerificationRequest | null = useMemo(() => {
    if (requests.length === 0) return null;
    if (requestId) {
      const found = requests.find((r) => r.requestId === requestId);
      if (found) return found;
    }
    return (
      requests.find((r) => r.hasConflict) ||
      requests.find((r) => r.requestStatus !== "VERIFIED") ||
      requests[0]
    );
  }, [requests, requestId]);

  // Previous submissions from the same applicant
  const previousSubmissions = useMemo(() => {
    if (!activeRequest) return [];
    return requests.filter(
      (r) =>
        r.applicantId === activeRequest.applicantId &&
        r.requestId !== activeRequest.requestId
    );
  }, [requests, activeRequest]);

  // Run live cryptographic signature / hash check against existing backend endpoint
  const runCryptoVerification = async (req: DerivedVerificationRequest) => {
    setCheckingCrypto(true);
    setCryptoCheck(null);
    try {
      const targetType = req.sourceType === "ASSET" ? "asset" : "identity";
      const data = await api.get(`/verification/${targetType}/${req.sourceId}`);
      setCryptoCheck({ ...data, checkedAt: new Date().toISOString() });
    } catch (err: any) {
      setCryptoCheck({
        valid: false,
        hashMatched: false,
        blockchainVerified: false,
        message: err?.message || "Verification endpoint returned no match.",
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setCheckingCrypto(false);
    }
  };

  useEffect(() => {
    if (activeRequest) {
      setCryptoCheck(null);
      setReviewerNotes("");
      setEvidenceChecklist({
        identityConfirmed: false,
        integrityVerified: false,
        conflictInvestigated: !activeRequest.hasConflict,
        scopeAuthorized: false,
      });
    }
  }, [activeRequest?.requestId]);

  const applicantOrg = useMemo(() => {
    if (!activeRequest) return null;
    const u = users.find((x) => Number(x.id) === Number(activeRequest.applicantId));
    if (!u) return null;
    return organizations.find((o) => Number(o.id) === Number(u.organizationId)) || null;
  }, [activeRequest, users, organizations]);

  const executeReviewAction = async () => {
    if (!activeRequest || !pendingAction || !isAuthorizedIssuer) return;
    setSubmittingAction(true);

    try {
      if (pendingAction === "approve") {
        if (activeRequest.sourceType === "IDENTITY") {
          await api.put(`/identities/${activeRequest.sourceId}/verify`);
        } else {
          await api.put(`/assets/${activeRequest.sourceId}/activate`);
          if (activeRequest.linkedIdentity && activeRequest.linkedIdentity.verificationStatus !== "VERIFIED") {
            await api.put(`/identities/${activeRequest.linkedIdentity.id}/verify`).catch(() => {});
          }
        }

        if (issueCredentialOnApprove && activeRequest.linkedIdentity && user?.id) {
          await api.post("/credentials", {
            identityId: activeRequest.linkedIdentity.id,
            issuerId: user.id,
            credentialType: credentialTypeToIssue || "VerifiedDocumentCredential",
          });
          showNotification(
            "success",
            "Verification Approved & Credential Issued",
            `Request ${activeRequest.requestId} approved and digital credential issued on-chain.`
          );
        } else {
          showNotification(
            "success",
            "Verification Approved",
            `Request ${activeRequest.requestId} has been approved.`
          );
        }
      } else if (pendingAction === "reject") {
        if (activeRequest.sourceType === "IDENTITY") {
          await api.put(`/identities/${activeRequest.sourceId}/reject`);
          showNotification(
            "info",
            "Verification Rejected",
            `Identity request ${activeRequest.requestId} marked as REJECTED.`
          );
        } else {
          await api.put(`/assets/${activeRequest.sourceId}/suspend`);
          showNotification(
            "info",
            "Document Suspended / Rejected",
            `Document ${activeRequest.requestId} suspended. Dedicated rejection reason persistence requires future /api/verification-requests backend endpoint.`
          );
        }
      } else if (pendingAction === "evidence") {
        if (activeRequest.sourceType === "ASSET") {
          await api.put(`/assets/${activeRequest.sourceId}/suspend`);
        }
        await api
          .post("/notifications", {
            type: "info",
            title: `Additional Evidence Requested (${activeRequest.requestId})`,
            message:
              reviewerNotes.trim() ||
              `Reviewer ${user?.fullName || "Issuer"} requested supporting evidence for ${activeRequest.documentTitle}.`,
          })
          .catch(() => {});
        showNotification(
          "info",
          "Additional Evidence Requested",
          "Applicant notification dispatched. Structured evidence-request tracking will persist once /api/verification-requests/:id/evidence is implemented."
        );
      } else if (pendingAction === "escalate") {
        if (activeRequest.sourceType === "IDENTITY") {
          await api.put(`/identities/${activeRequest.sourceId}/suspend`);
        } else {
          await api.put(`/assets/${activeRequest.sourceId}/suspend`);
        }
        await api
          .post("/notifications", {
            type: "error",
            title: `Manual Review Escalation (${activeRequest.requestId})`,
            message:
              reviewerNotes.trim() ||
              `Request ${activeRequest.requestId} escalated for senior institutional review.`,
          })
          .catch(() => {});
        showNotification(
          "info",
          "Request Escalated",
          "Escalation alert dispatched and record placed in suspended review hold."
        );
      }

      setPendingAction(null);
      await load();
    } catch (err: any) {
      showNotification("error", "Review Action Failed", err?.message || "Could not complete action.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const timelineEvents: TimelineEvent[] = useMemo(() => {
    if (!activeRequest) return [];
    const list: TimelineEvent[] = [
      {
        state: "SUBMITTED",
        title: "Applicant Submission Recorded",
        actor: activeRequest.applicantName,
        timestamp: activeRequest.submissionDate,
        detail: `${activeRequest.documentTitle} (${formatCategoryLabel(activeRequest.documentType)})`,
        completed: true,
      },
      {
        state: "AUTOMATED_CHECK",
        title: "Automated Digest & Duplicate Screening",
        actor: "AegisID Screening Engine",
        timestamp: activeRequest.submissionDate,
        detail: activeRequest.hasConflict
          ? "Conflict detected against existing submissions — flagged for manual issuer adjudication."
          : "Hash recorded. Institutional API connector unavailable; routed to manual issuer review.",
        completed: true,
      },
      {
        state: activeRequest.hasConflict ? "ESCALATED" : "ISSUER_REVIEW",
        title: activeRequest.hasConflict
          ? "Conflict Adjudication Hold"
          : "Issuer Manual Review",
        actor: activeRequest.assignedReviewer,
        timestamp: activeRequest.linkedCredential?.issuedAt || null,
        completed: ["VERIFIED", "REJECTED", "REVOKED"].includes(activeRequest.requestStatus),
        current: !["VERIFIED", "REJECTED", "REVOKED"].includes(activeRequest.requestStatus),
      },
    ];

    if (activeRequest.requestStatus === "VERIFIED") {
      list.push({
        state: "VERIFIED",
        title: "Approved & Verified by Authorized Issuer",
        actor: activeRequest.assignedReviewer,
        timestamp: activeRequest.linkedCredential?.issuedAt || activeRequest.submissionDate,
        detail: activeRequest.linkedCredential
          ? `Issued Digital Credential CRED-${activeRequest.linkedCredential.id}`
          : "Identity verification confirmed.",
        completed: true,
        current: true,
      });
    } else if (activeRequest.requestStatus === "REJECTED") {
      list.push({
        state: "REJECTED",
        title: "Request Rejected",
        actor: activeRequest.assignedReviewer,
        completed: true,
        current: true,
      });
    } else if (activeRequest.requestStatus === "REVOKED") {
      list.push({
        state: "REVOKED",
        title: "Attestation Revoked",
        actor: activeRequest.assignedReviewer,
        completed: true,
        current: true,
      });
    }
    return list;
  }, [activeRequest]);

  const confirmCopy: Record<
    Exclude<ReviewActionType, null>,
    { title: string; description: string; confirmLabel: string; destructive: boolean }
  > = {
    approve: {
      title: "Approve Verification Request",
      description: `Confirm approval of ${activeRequest?.requestId} for ${activeRequest?.applicantName}${
        issueCredentialOnApprove && activeRequest?.linkedIdentity
          ? ` and issue a new ${formatCategoryLabel(credentialTypeToIssue)} anchored on-chain`
          : ""
      }?`,
      confirmLabel: "Confirm Approval",
      destructive: false,
    },
    reject: {
      title: "Reject Verification Request",
      description: `Reject ${activeRequest?.requestId}? The applicant will not receive a verified credential for this submission.`,
      confirmLabel: "Reject Request",
      destructive: true,
    },
    evidence: {
      title: "Request Additional Evidence",
      description: `Place ${activeRequest?.requestId} on hold and notify the applicant that additional supporting documentation is required?`,
      confirmLabel: "Request Evidence",
      destructive: false,
    },
    escalate: {
      title: "Escalate for Senior Manual Review",
      description: `Escalate ${activeRequest?.requestId} to institutional compliance leads and place the record in review hold?`,
      confirmLabel: "Escalate Request",
      destructive: true,
    },
  };

  if (!isAuthorizedIssuer) {
    return (
      <div className="space-y-6 pb-8">
        <PageHeader
          title="Document Review Workspace"
          description="Restricted to authorized issuer and institutional reviewer personnel"
        />
        <ErrorState message="Your current role does not have authorization to access issuer review controls." />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Verification Review Workspace"
        description="Examine applicant evidence, preview documents, adjudicate conflicts, and execute authorized verification decisions"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onBackToQueue && (
              <button
                type="button"
                onClick={onBackToQueue}
                className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Queue</span>
              </button>
            )}
            {requests.length > 0 && (
              <select
                value={activeRequest?.requestId || ""}
                onChange={(e) => onSelectRequest?.(e.target.value)}
                aria-label="Select verification request"
                className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              >
                {requests.map((r) => (
                  <option key={r.requestId} value={r.requestId}>
                    {r.requestId} — {r.applicantName} ({r.documentTitle})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !activeRequest ? (
        <SectionCard>
          <EmptyState
            icon={<FileText className="w-5 h-5" />}
            title="No verification requests available"
            description="When applicants upload documents or register identities, you can inspect and adjudicate them here."
          />
        </SectionCard>
      ) : activeRequest ? (
        <>
          {/* Four-Layer Separated Status */}
          <FourLayerStatusPanel
            documentStatus={activeRequest.documentStatus}
            requestStatus={activeRequest.requestStatus}
            credentialStatus={activeRequest.credentialStatus}
            blockchainStatus={activeRequest.blockchainStatus}
            blockchainTxHash={activeRequest.blockchainTxHash}
          />

          {/* Conflict Warning Banner (Authorized Reviewer View) */}
          {activeRequest.hasConflict && activeRequest.conflictReason && (
            <ConflictWarningBanner
              conflictReason={activeRequest.conflictReason}
              relatedIds={activeRequest.relatedConflictIds}
              issuerReviewStatus="Assigned for Manual Adjudication"
              resolutionStatus="Evidence-Based (Never Auto-Reject First/Second Upload)"
              isAuthorizedReviewer
            />
          )}

          {/* Hybrid Verification 3-Method Inspection */}
          <SectionCard
            title="Hybrid Verification Channels"
            subtitle="Clearly separates automated institutional checks, cryptographic digest verification, and human issuer review"
            headerActions={
              <button
                type="button"
                onClick={() => runCryptoVerification(activeRequest)}
                disabled={checkingCrypto}
                className="h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>{checkingCrypto ? "Checking..." : "Run Cryptographic Check"}</span>
              </button>
            }
          >
            <HybridVerificationPanel
              institutionName={applicantOrg?.name || "External Registry"}
              issuerIdentity={
                activeRequest.linkedCredential
                  ? `Issuer #${activeRequest.linkedCredential.issuerId}`
                  : undefined
              }
              signatureVerified={
                Boolean(cryptoCheck?.hashMatched && cryptoCheck?.blockchainVerified) ||
                activeRequest.credentialStatus === "ACTIVE"
              }
              signatureHash={
                activeRequest.rawRecord?.assetHash ||
                activeRequest.rawRecord?.identityHash ||
                activeRequest.linkedCredential?.credentialHash
              }
              verificationTimestamp={
                cryptoCheck?.checkedAt || activeRequest.linkedCredential?.issuedAt || null
              }
              manualReviewStatus={
                activeRequest.requestStatus === "VERIFIED"
                  ? "Approved"
                  : activeRequest.requestStatus === "REJECTED"
                  ? "Rejected"
                  : "In Review"
              }
              activeMethod={activeRequest.verificationMethod}
            />

            {cryptoCheck && (
              <div className="mt-4 p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <StatusIndicator
                    status={cryptoCheck.hashMatched ? "VERIFIED" : "FAILED"}
                    label={
                      cryptoCheck.hashMatched
                        ? "SHA-256 Digest & Anchor Matched"
                        : "Cryptographic Check Failed"
                    }
                  />
                  <span className="text-slate-500 dark:text-slate-400">
                    — {cryptoCheck.message}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {format(new Date(cryptoCheck.checkedAt), "HH:mm:ss")}
                </span>
              </div>
            )}
          </SectionCard>

          {/* Main 2-Column Review Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left 7 Columns: Document Preview, Metadata, Applicant, Previous Submissions */}
            <div className="xl:col-span-7 space-y-6">
              <SectionCard
                title={
                  activeRequest.sourceType === "ASSET"
                    ? "Document Preview & Metadata"
                    : "Identity (DID) Cryptographic Record"
                }
                subtitle={`Request ${activeRequest.requestId} · Submitted ${format(
                  new Date(activeRequest.submissionDate),
                  "MMM d, yyyy HH:mm"
                )}`}
              >
                {activeRequest.sourceType === "ASSET" ? (
                  <div className="space-y-4">
                    <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50 dark:bg-[#0B1220]">
                      <FilePreview
                        fileName={activeRequest.rawRecord?.fileName}
                        fileFormat={activeRequest.rawRecord?.fileFormat}
                        fileUrl={
                          activeRequest.rawRecord?.fileName
                            ? digitalAssetApi.getDigitalAssetFileUrl(
                                activeRequest.assetCode || String(activeRequest.sourceId)
                              )
                            : undefined
                        }
                      />
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                      <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
                        <dt className="text-slate-500 dark:text-slate-400">Asset Reference</dt>
                        <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                          {activeRequest.assetCode}
                        </dd>
                      </div>
                      <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
                        <dt className="text-slate-500 dark:text-slate-400">Document Category</dt>
                        <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                          {formatCategoryLabel(activeRequest.documentType)}
                        </dd>
                      </div>
                      <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 sm:col-span-2">
                        <dt className="text-slate-500 dark:text-slate-400">SHA-256 Digest</dt>
                        <dd className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="font-mono text-[#3B82F6] dark:text-blue-400 truncate">
                            {activeRequest.rawRecord?.assetHash || "—"}
                          </span>
                          {activeRequest.rawRecord?.assetHash && (
                            <CopyButton text={activeRequest.rawRecord.assetHash} />
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Decentralized ID</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100 truncate">
                        {activeRequest.rawRecord?.did}
                      </dd>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Wallet Address</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100">
                        {formatHash(activeRequest.rawRecord?.walletAddress, 10, 8)}
                      </dd>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Identity Digest</dt>
                      <dd className="font-mono text-[#3B82F6] dark:text-blue-400">
                        {formatHash(activeRequest.rawRecord?.identityHash, 10, 8)}
                      </dd>
                    </div>
                  </dl>
                )}
              </SectionCard>

              {/* Applicant Information */}
              <SectionCard
                title="Applicant Information"
                subtitle="Account holder details and linked identity status"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {activeRequest.applicantName}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 truncate">
                        {activeRequest.applicantEmail || `Account #${activeRequest.applicantId}`}
                      </p>
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Organization</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 block">
                      {applicantOrg ? `${applicantOrg.name} (${applicantOrg.code})` : "Not mapped"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Linked DID</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 block truncate">
                      {activeRequest.linkedIdentity?.did || "No DID registered"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Identity Verification
                    </span>
                    <div className="mt-0.5">
                      <StatusIndicator
                        status={activeRequest.linkedIdentity?.verificationStatus || "PENDING"}
                      />
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Previous Submissions */}
              <SectionCard
                title="Applicant Submission History"
                subtitle="Other documents and identity records previously submitted by this applicant"
                noPadding
              >
                {previousSubmissions.length === 0 ? (
                  <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
                    No prior submissions recorded for this applicant.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {previousSubmissions.map((prev) => (
                      <li
                        key={prev.requestId}
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-[#182235]/50"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {prev.documentTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            {prev.requestId} · {format(new Date(prev.submissionDate), "MMM d, yyyy")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectRequest?.(prev.requestId)}
                          className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline shrink-0"
                        >
                          Inspect
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            </div>

            {/* Right 5 Columns: Evidence Checklist, Reviewer Notes, Authorized Controls, Timeline */}
            <div className="xl:col-span-5 space-y-6">
              <SectionCard
                title="Manual Review Decision"
                subtitle="Complete evidence checks and confirm your institutional decision"
              >
                <div className="space-y-4">
                  {/* Evidence Checklist */}
                  <div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Evidence Verification Checklist
                    </p>
                    <div className="space-y-2 text-xs">
                      {[
                        {
                          key: "identityConfirmed" as const,
                          label: "Applicant identity details match submitted document",
                        },
                        {
                          key: "integrityVerified" as const,
                          label: "Document preview and cryptographic digest inspected",
                        },
                        {
                          key: "conflictInvestigated" as const,
                          label: "Duplicate or competing ownership claims adjudicated",
                        },
                        {
                          key: "scopeAuthorized" as const,
                          label: "Document type falls within institution's issuer authority",
                        },
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-start gap-2 text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={evidenceChecklist[item.key]}
                            onChange={(e) =>
                              setEvidenceChecklist((prev) => ({
                                ...prev,
                                [item.key]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-[#3B82F6] focus:ring-[#3B82F6]"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Credential Issuance Option */}
                  {activeRequest.linkedIdentity && (
                    <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={issueCredentialOnApprove}
                          onChange={(e) => setIssueCredentialOnApprove(e.target.checked)}
                          className="rounded border-slate-300 dark:border-slate-600 text-[#3B82F6]"
                        />
                        <Award className="w-3.5 h-3.5 text-[#3B82F6]" />
                        <span>Issue digital credential upon approval</span>
                      </label>
                      {issueCredentialOnApprove && (
                        <input
                          type="text"
                          value={credentialTypeToIssue}
                          onChange={(e) => setCredentialTypeToIssue(e.target.value)}
                          placeholder="Credential type name"
                          className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                        />
                      )}
                    </div>
                  )}

                  {/* Reviewer Notes */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Reviewer Notes (Internal Audit Record)
                    </label>
                    <textarea
                      rows={3}
                      value={reviewerNotes}
                      onChange={(e) => setReviewerNotes(e.target.value)}
                      placeholder="Record rationale, conflict evidence evaluation, or requested follow-up items..."
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] resize-none"
                    />
                  </div>

                  {/* 4 Structured Authorized Actions */}
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPendingAction("approve")}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-[#16A34A] hover:bg-emerald-700 text-white transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPendingAction("reject")}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-[#DC2626] hover:bg-red-700 text-white transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPendingAction("evidence")}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <FileWarning className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>Request Evidence</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPendingAction("escalate")}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 transition-colors"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Escalate Review</span>
                    </button>
                  </div>

                  <BackendIntegrationNotice
                    title="Review Persistence Scope"
                    description="Approve, Reject, and Credential Issuance commit directly to existing backend identity, document, and credential APIs. Persistent reviewer note logs and structured evidence-request/escalation states will store natively once dedicated verification-request endpoints are added."
                    endpointHint="POST /api/verification-requests/:id/decision"
                  />
                </div>
              </SectionCard>

              <SectionCard
                title="Verification History & Timeline"
                subtitle="Chronological lifecycle progression"
              >
                <VerificationTimeline events={timelineEvents} />
              </SectionCard>
            </div>
          </div>
        </>
      ) : null}

      {pendingAction && (
        <ConfirmDialog
          isOpen={Boolean(pendingAction)}
          onClose={() => !submittingAction && setPendingAction(null)}
          onConfirm={executeReviewAction}
          title={confirmCopy[pendingAction].title}
          description={confirmCopy[pendingAction].description}
          confirmLabel={confirmCopy[pendingAction].confirmLabel}
          destructive={confirmCopy[pendingAction].destructive}
          loading={submittingAction}
        />
      )}
    </div>
  );
}
