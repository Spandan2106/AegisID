import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  RefreshCw,
  ClipboardList,
  AlertTriangle,
  Award,
  ShieldCheck,
  ArrowUpRight,
  FileCheck2,
} from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  EmptyState,
  ErrorState,
  TableSkeleton,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";
import {
  LifecycleStatusIndicator,
  VerificationMethodLabel,
} from "../components/ui/VerificationLifecycle";
import { buildVerificationRequests } from "../utils/roleWorkspace";

interface IssuerOverviewPageProps {
  onNavigate?: (tab: string) => void;
  onOpenReview?: (requestId: string) => void;
}

export function IssuerOverviewPage({
  onNavigate,
  onOpenReview,
}: IssuerOverviewPageProps) {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [assets, setAssets] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, i, c, u] = await Promise.all([
        api.get("/assets"),
        api.get("/identities"),
        api.get("/credentials"),
        api.get("/users").catch(() => []),
      ]);
      setAssets(Array.isArray(a) ? a : []);
      setIdentities(Array.isArray(i) ? i : []);
      setCredentials(Array.isArray(c) ? c : []);
      setUsers(Array.isArray(u) ? u : []);
    } catch (err: any) {
      setError(err?.message || "Failed to load issuer overview metrics.");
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

  const metrics = useMemo(() => {
    const pendingReviews = requests.filter((r) =>
      [
        "SUBMITTED",
        "PENDING",
        "AUTOMATED_CHECK",
        "ISSUER_REVIEW",
        "ADDITIONAL_EVIDENCE_REQUIRED",
        "ESCALATED",
      ].includes(r.requestStatus)
    ).length;
    const approved = requests.filter((r) => r.requestStatus === "VERIFIED").length;
    const rejected = requests.filter((r) => r.requestStatus === "REJECTED").length;
    const conflicts = requests.filter((r) => r.hasConflict).length;
    const issuedCredentials = credentials.filter((c) => c.status === "ACTIVE").length;
    const revokedCredentials = credentials.filter((c) => c.status === "REVOKED").length;

    return {
      incoming: requests.length,
      pendingReviews,
      approved,
      rejected,
      conflicts,
      issuedCredentials,
      revokedCredentials,
    };
  }, [requests, credentials]);

  const outcomeChart = useMemo(
    () => [
      { stage: "Pending / Review", count: metrics.pendingReviews },
      { stage: "Verified", count: metrics.approved },
      { stage: "Rejected", count: metrics.rejected },
      { stage: "Conflicts", count: metrics.conflicts },
    ],
    [metrics]
  );

  const methodChart = useMemo(() => {
    const manual = requests.filter(
      (r) => r.verificationMethod === "MANUAL_ISSUER_REVIEW"
    ).length;
    const digitalSig = requests.filter(
      (r) => r.verificationMethod === "DIGITAL_SIGNATURE"
    ).length;
    const instApi = requests.filter(
      (r) => r.verificationMethod === "INSTITUTIONAL_API"
    ).length;
    return [
      { name: "Manual Issuer Review", value: manual, color: "#8B5CF6" },
      { name: "Digital Signature", value: digitalSig, color: "#3B82F6" },
      { name: "Institutional API", value: instApi, color: "#06B6D4" },
    ];
  }, [requests]);

  const priorityQueue = useMemo(() => {
    return [...requests]
      .sort((a, b) => {
        if (a.hasConflict !== b.hasConflict) return a.hasConflict ? -1 : 1;
        const aPending = a.requestStatus !== "VERIFIED" ? 0 : 1;
        const bPending = b.requestStatus !== "VERIFIED" ? 0 : 1;
        if (aPending !== bPending) return aPending - bPending;
        return new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime();
      })
      .slice(0, 6);
  }, [requests]);

  const axisTickColor = isDark ? "#94A3B8" : "#64748B";
  const gridStroke = isDark ? "#1F2937" : "#E2E8F0";
  const tooltipStyle = {
    backgroundColor: isDark ? "#182235" : "#FFFFFF",
    borderColor: isDark ? "#334155" : "#E2E8F0",
    color: isDark ? "#F8FAFC" : "#0F172A",
    borderRadius: "6px",
    fontSize: "12px",
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Issuer Verification Overview"
        description={`Institutional verification desk for ${user?.fullName || "Issuer Officer"} — adjudicate document claims, resolve conflicts, and issue digital credentials`}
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
              onClick={() => onNavigate?.("issuer-queue")}
              className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Open Verification Queue</span>
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {/* 6 Issuer Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Incoming Requests"
          value={metrics.incoming}
          supportingText="Total tracked submissions"
          loading={loading}
          onClick={() => onNavigate?.("issuer-queue")}
        />
        <KpiCard
          label="Pending Reviews"
          value={metrics.pendingReviews}
          supportingText={
            metrics.conflicts > 0 ? `${metrics.conflicts} conflict flagged` : "Awaiting decision"
          }
          tone={metrics.pendingReviews > 0 ? "warning" : "default"}
          loading={loading}
          onClick={() => onNavigate?.("issuer-queue")}
        />
        <KpiCard
          label="Approved Verifications"
          value={metrics.approved}
          supportingText="Verified records"
          tone="success"
          loading={loading}
        />
        <KpiCard
          label="Rejected Verifications"
          value={metrics.rejected}
          supportingText="Declined submissions"
          tone={metrics.rejected > 0 ? "error" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Issued Credentials"
          value={metrics.issuedCredentials}
          supportingText="Active digital credentials"
          tone="info"
          loading={loading}
          onClick={() => onNavigate?.("credentials")}
        />
        <KpiCard
          label="Revoked Credentials"
          value={metrics.revokedCredentials}
          supportingText="Invalidated attestations"
          tone={metrics.revokedCredentials > 0 ? "error" : "default"}
          loading={loading}
          onClick={() => onNavigate?.("credentials")}
        />
      </div>

      {/* Quick Operational Links */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Incoming Requests Queue",
            icon: ClipboardList,
            color: "text-[#3B82F6]",
            onClick: () => onNavigate?.("issuer-queue"),
          },
          {
            label: "Document Review Workspace",
            icon: FileCheck2,
            color: "text-[#8B5CF6]",
            onClick: () => onNavigate?.("issuer-review"),
          },
          {
            label: "Credential Issuance & Revocation",
            icon: Award,
            color: "text-[#16A34A]",
            onClick: () => onNavigate?.("credentials"),
          },
          {
            label: "Identity Verification Registry",
            icon: ShieldCheck,
            color: "text-[#06B6D4]",
            onClick: () => onNavigate?.("identity"),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="flex items-center justify-between gap-2 px-4 py-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg text-left transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 ${item.color} shrink-0`} />
                <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {item.label}
                </span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Issuer Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <SectionCard
          title="Verification Queue Workload"
          subtitle="Live distribution across review states and conflict escalations"
          className="lg:col-span-3"
        >
          {loading ? (
            <div className="h-56 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={outcomeChart}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="stage"
                    stroke={axisTickColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke={axisTickColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    name="Requests"
                    fill="#3B82F6"
                    radius={[4, 4, 0, 0]}
                    barSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Hybrid Verification Methods"
          subtitle="Distribution across automated, signature, and manual channels"
          className="lg:col-span-2"
        >
          {loading ? (
            <div className="h-56 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
          ) : requests.length === 0 ? (
            <EmptyState
              title="No requests in queue"
              description="Submitted verification requests will populate method analytics."
            />
          ) : (
            <div className="flex flex-col justify-between h-full">
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={methodChart.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={62}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {methodChart
                        .filter((d) => d.value > 0)
                        .map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                {methodChart.map((m) => (
                  <div key={m.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-xs"
                        style={{ backgroundColor: m.color }}
                      />
                      <span>{m.name}</span>
                    </span>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Priority Incoming Verification Requests */}
      <SectionCard
        title="Priority Review Queue"
        subtitle="Conflicts and pending applicant submissions prioritized for issuer adjudication"
        headerActions={
          <button
            type="button"
            onClick={() => onNavigate?.("issuer-queue")}
            className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
          >
            View full queue
          </button>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Request ID</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Document Type</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={4} columns={7} />
              ) : priorityQueue.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={<ClipboardList className="w-5 h-5" />}
                      title="No incoming verification requests"
                      description="When applicants upload documents or register identities, they appear here for review."
                    />
                  </td>
                </tr>
              ) : (
                priorityQueue.map((req) => (
                  <tr
                    key={req.requestId}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{req.requestId}</span>
                        {req.hasConflict && (
                          <span title="Conflict detected — manual adjudication required">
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
                        {req.applicantEmail || `User #${req.applicantId}`}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {formatCategoryLabel(req.documentType)}
                    </td>
                    <td className="px-4 py-3">
                      <VerificationMethodLabel method={req.verificationMethod} />
                    </td>
                    <td className="px-4 py-3">
                      <LifecycleStatusIndicator state={req.requestStatus} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {format(new Date(req.submissionDate), "MMM d, yyyy")}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenReview?.(req.requestId)}
                        className="px-2.5 py-1 rounded text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
