import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { format } from "date-fns";
import {
  RefreshCw,
  Search,
  AlertTriangle,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  ErrorState,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";
import {
  LifecycleStatusIndicator,
  VerificationMethodLabel,
} from "../components/ui/VerificationLifecycle";
import { buildVerificationRequests } from "../utils/roleWorkspace";

interface IssuerQueuePageProps {
  onOpenReview: (requestId: string) => void;
}

export function IssuerQueuePage({ onOpenReview }: IssuerQueuePageProps) {
  const [assets, setAssets] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [queueFilter, setQueueFilter] = useState<
    "ALL" | "PENDING" | "VERIFIED" | "REJECTED" | "CONFLICTS"
  >("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, i, c, u] = await Promise.all([
        api.get("/assets"),
        api.get("/identities"),
        api.get("/credentials"),
        api.get("/users").catch(() => []),
        api.get("/users/institution"),
      ]);
      setAssets(Array.isArray(a) ? a : []);
      setIdentities(Array.isArray(i) ? i : []);
      setCredentials(Array.isArray(c) ? c : []);
      setUsers(Array.isArray(u) ? u : []);
    } catch (err: any) {
      setError(err?.message || "Failed to load verification request queue.");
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

  const counts = useMemo(() => {
    const pending = requests.filter((r) =>
      [
        "DRAFT",
        "SUBMITTED",
        "PENDING",
        "AUTOMATED_CHECK",
        "ISSUER_REVIEW",
        "ADDITIONAL_EVIDENCE_REQUIRED",
        "ESCALATED",
      ].includes(r.requestStatus)
    ).length;
    const verified = requests.filter((r) => r.requestStatus === "VERIFIED").length;
    const rejected = requests.filter(
      (r) => r.requestStatus === "REJECTED" || r.requestStatus === "REVOKED"
    ).length;
    const conflicts = requests.filter((r) => r.hasConflict).length;
    return { total: requests.length, pending, verified, rejected, conflicts };
  }, [requests]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (queueFilter === "PENDING") {
        if (
          ![
            "DRAFT",
            "SUBMITTED",
            "PENDING",
            "AUTOMATED_CHECK",
            "ISSUER_REVIEW",
            "ADDITIONAL_EVIDENCE_REQUIRED",
            "ESCALATED",
          ].includes(r.requestStatus)
        ) {
          return false;
        }
      } else if (queueFilter === "VERIFIED") {
        if (r.requestStatus !== "VERIFIED") return false;
      } else if (queueFilter === "REJECTED") {
        if (r.requestStatus !== "REJECTED" && r.requestStatus !== "REVOKED") return false;
      } else if (queueFilter === "CONFLICTS") {
        if (!r.hasConflict) return false;
      }

      if (methodFilter !== "ALL" && r.verificationMethod !== methodFilter) return false;

      if (q) {
        const hay = [
          r.requestId,
          r.applicantName,
          r.applicantEmail,
          r.documentTitle,
          r.documentType,
          r.assignedReviewer,
          r.assetCode,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, queueFilter, methodFilter, searchQuery]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [queueFilter, methodFilter, searchQuery]);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Incoming Verification Requests"
        description="Institutional review queue for submitted documents, identity claims, and flagged ownership conflicts"
        actions={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Queue</span>
          </button>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Pending Reviews"
          value={counts.pending}
          tone={counts.pending > 0 ? "warning" : "default"}
          loading={loading}
          onClick={() => setQueueFilter("PENDING")}
        />
        <KpiCard
          label="Verified Records"
          value={counts.verified}
          tone="success"
          loading={loading}
          onClick={() => setQueueFilter("VERIFIED")}
        />
        <KpiCard
          label="Rejected / Revoked"
          value={counts.rejected}
          tone={counts.rejected > 0 ? "error" : "default"}
          loading={loading}
          onClick={() => setQueueFilter("REJECTED")}
        />
        <KpiCard
          label="Conflict Warnings"
          value={counts.conflicts}
          supportingText="Requires manual adjudication"
          tone={counts.conflicts > 0 ? "warning" : "default"}
          loading={loading}
          onClick={() => setQueueFilter("CONFLICTS")}
        />
      </div>

      <SectionCard
        title="Verification Request Registry"
        subtitle="Open any request to inspect document previews, evidence, conflict warnings, and issue a formal decision"
        noPadding
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, applicant, type..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-52"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter by verification method"
              className="h-8 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ALL">All Methods</option>
              <option value="MANUAL_ISSUER_REVIEW">Manual Issuer Review</option>
              <option value="DIGITAL_SIGNATURE">Digital Signature</option>
              <option value="INSTITUTIONAL_API">Institutional API</option>
            </select>

            <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 text-xs">
              {(
                [
                  { key: "ALL", label: "All" },
                  { key: "PENDING", label: "Pending" },
                  { key: "VERIFIED", label: "Verified" },
                  { key: "REJECTED", label: "Rejected" },
                  { key: "CONFLICTS", label: "Conflicts" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setQueueFilter(tab.key)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    queueFilter === tab.key
                      ? "bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Request ID</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Document Type</th>
                <th className="px-4 py-3">Submission Date</th>
                <th className="px-4 py-3">Verification Method</th>
                <th className="px-4 py-3">Current Status</th>
                <th className="px-4 py-3">Assigned Reviewer</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={5} columns={8} />
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={<ClipboardList className="w-5 h-5" />}
                      title="No matching verification requests"
                      description="Adjust your filters or wait for new applicant submissions."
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
                          <span title="Conflict flagged — manual review required">
                            <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {req.applicantName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {req.applicantEmail || `Account #${req.applicantId}`}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {formatCategoryLabel(req.documentType)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                        {req.documentTitle}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {format(new Date(req.submissionDate), "MMM d, yyyy")}
                    </td>
                    <td className="px-4 py-3">
                      <VerificationMethodLabel method={req.verificationMethod} />
                    </td>
                    <td className="px-4 py-3">
                      <LifecycleStatusIndicator state={req.requestStatus} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {req.assignedReviewer}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenReview(req.requestId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                      >
                        <span>Review</span>
                        <ArrowRight className="w-3.5 h-3.5" />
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
    </div>
  );
}
