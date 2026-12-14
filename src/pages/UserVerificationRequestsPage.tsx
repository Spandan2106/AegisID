import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { format } from "date-fns";
import {
  ClipboardList,
  RefreshCw,
  Upload,
  Search,
  Eye,
  AlertTriangle,
} from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";
import {
  LifecycleStatusIndicator,
  VerificationMethodLabel,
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

interface UserVerificationRequestsPageProps {
  onNavigate?: (tab: string, options?: { openUpload?: boolean }) => void;
}

export function UserVerificationRequestsPage({
  onNavigate,
}: UserVerificationRequestsPageProps) {
  const { user } = useAuth();
  const [assets, setAssets] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedRequest, setSelectedRequest] = useState<DerivedVerificationRequest | null>(
    null
  );

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, i, c] = await Promise.all([
        api.get("/assets"),
        api.get("/identities"),
        api.get("/credentials"),
      ]);
      setAssets(Array.isArray(a) ? a : []);
      setIdentities(Array.isArray(i) ? i : []);
      setCredentials(Array.isArray(c) ? c : []);
    } catch (err: any) {
      setError(err?.message || "Failed to load verification requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const requests = useMemo(() => {
    const all = buildVerificationRequests({ assets, identities, credentials });
    if (user?.role === "USER") {
      return all.filter((r) => Number(r.applicantId) === Number(user.id));
    }
    return all;
  }, [assets, identities, credentials, user]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== "ALL" && r.requestStatus !== statusFilter) return false;
      if (q) {
        const hay = [r.requestId, r.documentTitle, r.documentType, r.assetCode]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, searchQuery, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const kpis = useMemo(() => {
    const pending = requests.filter((r) =>
      [
        "SUBMITTED",
        "PENDING",
        "AUTOMATED_CHECK",
        "ISSUER_REVIEW",
        "ADDITIONAL_EVIDENCE_REQUIRED",
        "ESCALATED",
      ].includes(r.requestStatus)
    ).length;
    const verified = requests.filter((r) => r.requestStatus === "VERIFIED").length;
    const rejectedOrRevoked = requests.filter(
      (r) => r.requestStatus === "REJECTED" || r.requestStatus === "REVOKED"
    ).length;
    const conflicts = requests.filter((r) => r.hasConflict).length;
    return { total: requests.length, pending, verified, rejectedOrRevoked, conflicts };
  }, [requests]);

  const buildTimeline = (req: DerivedVerificationRequest): TimelineEvent[] => {
    const events: TimelineEvent[] = [
      {
        state: "SUBMITTED",
        title:
          req.sourceType === "ASSET"
            ? "Document Uploaded & Hash Computed"
            : "Identity Record Registered",
        actor: user?.fullName || req.applicantName,
        timestamp: req.submissionDate,
        detail:
          "Record submitted off-chain. Upload alone does not establish verified ownership until issuer review completes.",
        completed: true,
      },
      {
        state: "AUTOMATED_CHECK",
        title: "Automated Integrity & Conflict Screening",
        actor: "AegisID Verification Engine",
        timestamp: req.submissionDate,
        detail: req.hasConflict
          ? "Potential duplicate/conflict detected — escalated for manual issuer review without automatic rejection."
          : "SHA-256 digest generated. External institutional API connector not yet configured; routed to issuer review.",
        completed: true,
      },
      {
        state: req.hasConflict ? "ESCALATED" : "ISSUER_REVIEW",
        title: req.hasConflict
          ? "Escalated for Conflict Adjudication"
          : "Authorized Issuer Review",
        actor: req.assignedReviewer,
        timestamp: req.linkedCredential?.issuedAt || null,
        detail:
          req.requestStatus === "VERIFIED"
            ? "Authorized issuer verified identity evidence and approved credential issuance."
            : req.requestStatus === "REJECTED"
            ? "Issuer reviewer rejected the verification request."
            : "Awaiting review and decision by authorized institutional personnel.",
        completed: ["VERIFIED", "REJECTED", "REVOKED"].includes(req.requestStatus),
        current: [
          "PENDING",
          "ISSUER_REVIEW",
          "ADDITIONAL_EVIDENCE_REQUIRED",
          "ESCALATED",
        ].includes(req.requestStatus),
      },
    ];

    if (req.requestStatus === "VERIFIED") {
      events.push({
        state: "VERIFIED",
        title: "Verified & Digital Credential Active",
        actor: req.assignedReviewer,
        timestamp: req.linkedCredential?.issuedAt || req.submissionDate,
        detail: req.linkedCredential
          ? `Credential #${req.linkedCredential.id} (${formatCategoryLabel(req.linkedCredential.credentialType)}) issued and anchored on-chain.`
          : "Identity verification confirmed by authorized issuer.",
        completed: true,
        current: true,
      });
    } else if (req.requestStatus === "REJECTED") {
      events.push({
        state: "REJECTED",
        title: "Verification Request Rejected",
        actor: req.assignedReviewer,
        detail: "Review the document metadata or contact your issuing institution to resubmit.",
        completed: true,
        current: true,
      });
    } else if (req.requestStatus === "REVOKED") {
      events.push({
        state: "REVOKED",
        title: "Credential / Record Revoked",
        actor: req.assignedReviewer,
        detail: "Previously issued attestation has been revoked and is no longer valid.",
        completed: true,
        current: true,
      });
    }

    return events;
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="My Verification Requests"
        description="Track issuer review progress, conflict notices, and verification timelines for your submitted documents and identity"
        actions={
          <>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("assets", { openUpload: true })}
              className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Submit New Document</span>
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Requests" value={kpis.total} loading={loading} />
        <KpiCard
          label="Pending / Under Review"
          value={kpis.pending}
          tone={kpis.pending > 0 ? "warning" : "default"}
          loading={loading}
        />
        <KpiCard label="Verified" value={kpis.verified} tone="success" loading={loading} />
        <KpiCard
          label="Rejected / Revoked"
          value={kpis.rejectedOrRevoked}
          tone={kpis.rejectedOrRevoked > 0 ? "error" : "default"}
          supportingText={
            kpis.conflicts > 0 ? `${kpis.conflicts} flagged for conflict check` : undefined
          }
          loading={loading}
        />
      </div>

      <BackendIntegrationNotice
        title="Live Registry Synchronization"
        description="Verification requests below are derived directly from your real uploaded documents, DID identity records, and issued credentials. Submitting additional evidence packets or selecting a specific target issuing institution will activate once dedicated verification-request endpoints are added to the backend."
        endpointHint="POST /api/verification-requests, POST /api/verification-requests/:id/evidence"
      />

      <SectionCard
        title="Verification Request Tracker"
        subtitle="Select any request to view its 4-layer separated status, hybrid verification details, and full lifecycle timeline"
        noPadding
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search request or document..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-52"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ALL">All Lifecycle States</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="PENDING">Pending</option>
              <option value="ISSUER_REVIEW">Under Issuer Review</option>
              <option value="ADDITIONAL_EVIDENCE_REQUIRED">Additional Evidence Required</option>
              <option value="ESCALATED">Escalated</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="REVOKED">Revoked</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Request ID</th>
                <th className="px-4 py-3">Document / Record</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Request Status</th>
                <th className="px-4 py-3">Credential</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-5 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={4} columns={7} />
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={<ClipboardList className="w-5 h-5" />}
                      title="No verification requests"
                      description="Upload a document from My Documents to initiate verification."
                    />
                  </td>
                </tr>
              ) : (
                paginated.map((req) => (
                  <tr
                    key={req.requestId}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{req.requestId}</span>
                        {req.hasConflict && (
                          <span title="Conflict flagged for issuer review">
                            <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {req.documentTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatCategoryLabel(req.documentType)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <VerificationMethodLabel method={req.verificationMethod} />
                    </td>
                    <td className="px-4 py-3">
                      <LifecycleStatusIndicator state={req.requestStatus} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {req.credentialStatus === "ACTIVE"
                        ? "Issued & Active"
                        : req.credentialStatus === "REVOKED"
                        ? "Revoked"
                        : "Not Issued"}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {format(new Date(req.submissionDate), "MMM d, yyyy")}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(req)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > 0 && (
          <PaginationControls
            totalItems={filtered.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </SectionCard>

      {/* Detailed Request Drawer/Modal */}
      <Modal
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={selectedRequest ? `Request ${selectedRequest.requestId}` : ""}
        subtitle={
          selectedRequest
            ? `${selectedRequest.documentTitle} · ${formatCategoryLabel(selectedRequest.documentType)}`
            : ""
        }
        size="xl"
      >
        {selectedRequest && (
          <div className="space-y-5">
            <FourLayerStatusPanel
              documentStatus={selectedRequest.documentStatus}
              requestStatus={selectedRequest.requestStatus}
              credentialStatus={selectedRequest.credentialStatus}
              blockchainStatus={selectedRequest.blockchainStatus}
              blockchainTxHash={selectedRequest.blockchainTxHash}
            />

            {selectedRequest.hasConflict && selectedRequest.conflictReason && (
              <ConflictWarningBanner
                conflictReason={selectedRequest.conflictReason}
                relatedIds={selectedRequest.relatedConflictIds}
                issuerReviewStatus="Pending Authorized Issuer Adjudication"
                resolutionStatus="Evidence-Based (No First-Upload-Wins)"
                isAuthorizedReviewer={false}
              />
            )}

            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                Hybrid Verification Methods
              </h4>
              <HybridVerificationPanel
                institutionName="Assigned Issuing Authority"
                issuerIdentity={
                  selectedRequest.linkedCredential
                    ? `Issuer #${selectedRequest.linkedCredential.issuerId}`
                    : undefined
                }
                signatureVerified={selectedRequest.credentialStatus === "ACTIVE"}
                signatureHash={
                  selectedRequest.linkedCredential?.credentialHash ||
                  selectedRequest.rawRecord?.assetHash
                }
                verificationTimestamp={selectedRequest.linkedCredential?.issuedAt || null}
                manualReviewStatus={
                  selectedRequest.requestStatus === "VERIFIED"
                    ? "Approved by Issuer"
                    : selectedRequest.requestStatus === "REJECTED"
                    ? "Rejected by Issuer"
                    : "Queued for Issuer Review"
                }
                activeMethod={selectedRequest.verificationMethod}
              />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Verification Lifecycle Timeline
              </h4>
              <VerificationTimeline events={buildTimeline(selectedRequest)} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
