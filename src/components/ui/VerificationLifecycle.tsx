import React from "react";
import {
  FileText,
  Send,
  Clock,
  Cpu,
  UserCheck,
  FileWarning,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Ban,
  ShieldCheck,
  Server,
  KeyRound,
  Info,
  Link2,
} from "lucide-react";
import { format } from "date-fns";
import {
  VerificationLifecycleState,
  VerificationMethodType,
} from "../../utils/roleWorkspace";
import { CopyButton, formatHash } from "./EnterpriseUI";

/* ============================================================================
   10-STATE VERIFICATION LIFECYCLE INDICATOR
============================================================================ */
const LIFECYCLE_META: Record<
  VerificationLifecycleState,
  {
    label: string;
    toneClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  DRAFT: {
    label: "Draft",
    toneClass: "text-slate-500 dark:text-slate-400",
    icon: FileText,
  },
  SUBMITTED: {
    label: "Submitted",
    toneClass: "text-[#3B82F6] dark:text-blue-400",
    icon: Send,
  },
  PENDING: {
    label: "Pending",
    toneClass: "text-[#D97706] dark:text-amber-400",
    icon: Clock,
  },
  AUTOMATED_CHECK: {
    label: "Automated Check",
    toneClass: "text-[#06B6D4] dark:text-cyan-400",
    icon: Cpu,
  },
  ISSUER_REVIEW: {
    label: "Under Issuer Review",
    toneClass: "text-[#8B5CF6] dark:text-violet-400",
    icon: UserCheck,
  },
  ADDITIONAL_EVIDENCE_REQUIRED: {
    label: "Additional Evidence Required",
    toneClass: "text-[#D97706] dark:text-amber-400",
    icon: FileWarning,
  },
  ESCALATED: {
    label: "Escalated",
    toneClass: "text-[#D97706] dark:text-amber-400",
    icon: AlertTriangle,
  },
  VERIFIED: {
    label: "Verified",
    toneClass: "text-[#16A34A] dark:text-emerald-400",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    toneClass: "text-[#DC2626] dark:text-red-400",
    icon: XCircle,
  },
  REVOKED: {
    label: "Revoked",
    toneClass: "text-[#DC2626] dark:text-red-400",
    icon: Ban,
  },
};

export function LifecycleStatusIndicator({
  state,
}: {
  state: VerificationLifecycleState;
}) {
  const meta = LIFECYCLE_META[state] || LIFECYCLE_META.PENDING;
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.toneClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}

export function VerificationMethodLabel({
  method,
}: {
  method: VerificationMethodType;
}) {
  if (method === "INSTITUTIONAL_API") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
        <Server className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
        <span>Institutional API</span>
      </span>
    );
  }
  if (method === "DIGITAL_SIGNATURE") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
        <KeyRound className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
        <span>Digital Signature</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
      <UserCheck className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
      <span>Manual Issuer Review</span>
    </span>
  );
}

/* ============================================================================
   FOUR-LAYER SEPARATED STATUS PANEL
   Never merges Document, Verification Request, Credential, and Blockchain status
============================================================================ */
export function FourLayerStatusPanel({
  documentStatus,
  requestStatus,
  credentialStatus,
  blockchainStatus,
  blockchainTxHash,
}: {
  documentStatus: string;
  requestStatus: VerificationLifecycleState;
  credentialStatus: "ACTIVE" | "REVOKED" | "EXPIRED" | "NOT_ISSUED";
  blockchainStatus: "ANCHORED" | "NOT_ANCHORED";
  blockchainTxHash?: string | null;
}) {
  const docDisplay =
    documentStatus === "UPLOADED" || documentStatus === "ACTIVE" || documentStatus === "REGISTERED"
      ? requestStatus === "VERIFIED"
        ? "Registered (Verified)"
        : "Uploaded (Unverified)"
      : documentStatus;

  const credLabel =
    credentialStatus === "ACTIVE"
      ? "Issued & Active"
      : credentialStatus === "REVOKED"
      ? "Revoked (Invalid)"
      : credentialStatus === "EXPIRED"
      ? "Expired"
      : "Not Issued";

  const credTone =
    credentialStatus === "ACTIVE"
      ? "text-[#16A34A] dark:text-emerald-400"
      : credentialStatus === "REVOKED"
      ? "text-[#DC2626] dark:text-red-400"
      : credentialStatus === "EXPIRED"
      ? "text-[#D97706] dark:text-amber-400"
      : "text-slate-500 dark:text-slate-400";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          1. Document Status
        </p>
        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-1">
          {docDisplay}
        </p>
      </div>

      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          2. Verification Request
        </p>
        <div className="mt-1">
          <LifecycleStatusIndicator state={requestStatus} />
        </div>
      </div>

      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          3. Credential Status
        </p>
        <p className={`text-xs font-semibold mt-1 ${credTone}`}>{credLabel}</p>
      </div>

      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          4. Blockchain Anchor
        </p>
        <div className="mt-1 flex items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
              blockchainStatus === "ANCHORED"
                ? "text-[#16A34A] dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>{blockchainStatus === "ANCHORED" ? "Anchored" : "Not Anchored"}</span>
          </span>
          {blockchainTxHash && <CopyButton text={blockchainTxHash} />}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   VERIFICATION REQUEST LIFECYCLE TIMELINE
============================================================================ */
export interface TimelineEvent {
  state: VerificationLifecycleState;
  title: string;
  actor?: string;
  timestamp?: string | null;
  detail?: string;
  completed: boolean;
  current?: boolean;
}

export function VerificationTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-2.5 space-y-4">
      {events.map((ev, idx) => {
        const meta = LIFECYCLE_META[ev.state] || LIFECYCLE_META.PENDING;
        return (
          <li key={`${ev.state}-${idx}`} className="ml-5 relative">
            <span
              className={`absolute -left-[25px] top-0.5 w-3 h-3 rounded-full border-2 ${
                ev.current
                  ? "bg-[#3B82F6] border-blue-200 dark:border-blue-900"
                  : ev.completed
                  ? "bg-[#16A34A] border-emerald-100 dark:border-emerald-950"
                  : "bg-slate-200 dark:bg-slate-700 border-white dark:border-[#111827]"
              }`}
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-xs font-semibold ${
                    ev.completed || ev.current
                      ? "text-slate-900 dark:text-slate-100"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {ev.title}
                </span>
                <span className={`text-[11px] font-medium ${meta.toneClass}`}>
                  ({meta.label})
                </span>
              </div>
              {ev.timestamp && (
                <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  {format(new Date(ev.timestamp), "MMM d, yyyy HH:mm")}
                </span>
              )}
            </div>
            {ev.actor && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Responsible actor: <span className="font-medium text-slate-700 dark:text-slate-300">{ev.actor}</span>
              </p>
            )}
            {ev.detail && (
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                {ev.detail}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ============================================================================
   CONFLICT WARNING BANNER (No First-Upload-Wins Policy)
============================================================================ */
export function ConflictWarningBanner({
  conflictReason,
  relatedIds,
  issuerReviewStatus,
  resolutionStatus,
  isAuthorizedReviewer = false,
}: {
  conflictReason: string;
  relatedIds: string[];
  issuerReviewStatus: string;
  resolutionStatus: string;
  isAuthorizedReviewer?: boolean;
}) {
  return (
    <div className="p-4 rounded-lg bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-800/70 space-y-2.5">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-semibold text-amber-950 dark:text-amber-200">
            Potential Document Conflict Detected — Manual Adjudication Required
          </h4>
          <p className="text-xs text-amber-900/90 dark:text-amber-300/90 mt-1 leading-relaxed">
            {conflictReason}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-amber-200 dark:border-amber-900/60 text-xs">
        <div>
          <span className="text-[11px] text-amber-800/80 dark:text-amber-400/80 block">
            Related References
          </span>
          <span className="font-mono font-medium text-amber-950 dark:text-amber-100">
            {isAuthorizedReviewer
              ? relatedIds.length > 0
                ? relatedIds.join(", ")
                : "Pending linkage"
              : `${relatedIds.length} related submission${relatedIds.length === 1 ? "" : "s"} (details redacted)`}
          </span>
        </div>
        <div>
          <span className="text-[11px] text-amber-800/80 dark:text-amber-400/80 block">
            Issuer Review Status
          </span>
          <span className="font-medium text-amber-950 dark:text-amber-100">
            {issuerReviewStatus}
          </span>
        </div>
        <div>
          <span className="text-[11px] text-amber-800/80 dark:text-amber-400/80 block">
            Resolution Policy
          </span>
          <span className="font-medium text-amber-950 dark:text-amber-100">
            {resolutionStatus}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   HYBRID VERIFICATION 3-METHOD OVERVIEW PANEL
============================================================================ */
export function HybridVerificationPanel({
  institutionName,
  issuerIdentity,
  signatureVerified,
  signatureHash,
  verificationTimestamp,
  manualReviewStatus,
  activeMethod,
}: {
  institutionName?: string;
  issuerIdentity?: string;
  signatureVerified: boolean;
  signatureHash?: string | null;
  verificationTimestamp?: string | null;
  manualReviewStatus: string;
  activeMethod?: VerificationMethodType;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Method 1: Institutional API */}
      <div
        className={`p-4 rounded-lg border ${
          activeMethod === "INSTITUTIONAL_API"
            ? "border-[#06B6D4] bg-cyan-50/30 dark:bg-cyan-950/20"
            : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-[#06B6D4]" />
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              1. Institutional API
            </h4>
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Automated
          </span>
        </div>
        <dl className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Institution</dt>
            <dd className="font-medium text-slate-800 dark:text-slate-200 truncate">
              {institutionName || "Not bound"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Integration</dt>
            <dd className="font-medium text-[#D97706] dark:text-amber-400">
              Connector Unavailable
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Response</dt>
            <dd className="text-slate-500 dark:text-slate-400">Not executed</dd>
          </div>
        </dl>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
          External institutional registry API integration requires backend connector configuration.
        </p>
      </div>

      {/* Method 2: Digital Signature */}
      <div
        className={`p-4 rounded-lg border ${
          activeMethod === "DIGITAL_SIGNATURE"
            ? "border-[#3B82F6] bg-blue-50/30 dark:bg-blue-950/20"
            : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#3B82F6]" />
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              2. Digital Signature
            </h4>
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Cryptographic
          </span>
        </div>
        <dl className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Issuer</dt>
            <dd className="font-medium text-slate-800 dark:text-slate-200 truncate">
              {issuerIdentity || "Awaiting issuance"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Integrity</dt>
            <dd
              className={`font-medium ${
                signatureVerified
                  ? "text-[#16A34A] dark:text-emerald-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {signatureVerified ? "Digest & Anchor Verified" : "No Signed Credential"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Digest</dt>
            <dd className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
              {formatHash(signatureHash, 8, 4)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Checked</dt>
            <dd className="tabular-nums text-slate-600 dark:text-slate-300">
              {verificationTimestamp
                ? format(new Date(verificationTimestamp), "MMM d, HH:mm")
                : "—"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Method 3: Manual Issuer Verification */}
      <div
        className={`p-4 rounded-lg border ${
          activeMethod === "MANUAL_ISSUER_REVIEW"
            ? "border-[#8B5CF6] bg-violet-50/30 dark:bg-violet-950/20"
            : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#8B5CF6]" />
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              3. Manual Issuer Review
            </h4>
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Human Review
          </span>
        </div>
        <dl className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Review State</dt>
            <dd className="font-medium text-slate-800 dark:text-slate-200">
              {manualReviewStatus}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Adjudication</dt>
            <dd className="text-slate-600 dark:text-slate-300">Evidence &amp; Conflict Check</dd>
          </div>
        </dl>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
          Authorized issuer personnel inspect source documents, evidence, and ownership conflicts before issuing credentials.
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
   BACKEND INTEGRATION BOUNDARY NOTICE
   Transparently identifies frontend workflows awaiting future backend APIs
============================================================================ */
export function BackendIntegrationNotice({
  title,
  description,
  endpointHint,
}: {
  title: string;
  description: string;
  endpointHint?: string;
}) {
  return (
    <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#182235]/60 border border-slate-200 dark:border-slate-700/80 flex items-start gap-2.5 text-xs">
      <Info className="w-4 h-4 text-[#3B82F6] dark:text-blue-400 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="font-medium text-slate-900 dark:text-slate-100">{title}</p>
        <p className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
          {description}
        </p>
        {endpointHint && (
          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Required backend capability: {endpointHint}
          </p>
        )}
      </div>
    </div>
  );
}
