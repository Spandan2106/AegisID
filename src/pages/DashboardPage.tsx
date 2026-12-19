import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { format, subDays, startOfDay, isAfter } from "date-fns";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  Upload,
  FolderKanban,
  ShieldCheck,
  Award,
  ArrowUpRight,
  FileText,
  RefreshCw,
  Fingerprint,
  ClipboardList,
  Info,
} from "lucide-react";
import { ActivityHeatmap } from "../components/ActivityHeatmap";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  EmptyState,
  ErrorState,
  TableSkeleton,
  formatCategoryLabel,
  formatHash,
} from "../components/ui/EnterpriseUI";
import { LifecycleStatusIndicator } from "../components/ui/VerificationLifecycle";
import { buildVerificationRequests } from "../utils/roleWorkspace";

interface DashboardPageProps {
  onNavigate?: (
    tab: string,
    options?: { openUpload?: boolean; verifyAssetId?: string; credentialId?: string }
  ) => void;
}

const CHART_COLORS = {
  blue: "#3B82F6",
  violet: "#8B5CF6",
  cyan: "#06B6D4",
  success: "#16A34A",
  warning: "#D97706",
  error: "#DC2626",
  neutral: "#64748B",
};

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [assets, setAssets] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ids, creds, assetList, logs] = await Promise.all([
        api.get("/identities"),
        api.get("/credentials"),
        api.get("/assets"),
        api.get("/audit"),
      ]);
      setIdentities(Array.isArray(ids) ? ids : []);
      setCredentials(Array.isArray(creds) ? creds : []);
      setAssets(Array.isArray(assetList) ? assetList : []);
      setAuditLogs(Array.isArray(logs) ? logs : []);
    } catch (err: any) {
      setError(err.message || "Failed to load document owner dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Scope records to current Document Owner when role is USER
  const isOwnerScoped = user?.role === "USER";

  const userIdentities = useMemo(() => {
    if (!isOwnerScoped) return identities;
    return identities.filter((i) => Number(i.userId) === Number(user?.id));
  }, [identities, isOwnerScoped, user?.id]);

  const userIdentityIds = useMemo(
    () => new Set(userIdentities.map((i) => Number(i.id))),
    [userIdentities]
  );

  const userCredentials = useMemo(() => {
    if (!isOwnerScoped) return credentials;
    return credentials.filter((c) => userIdentityIds.has(Number(c.identityId)));
  }, [credentials, isOwnerScoped, userIdentityIds]);

  const userAssets = useMemo(() => {
    if (!isOwnerScoped) return assets;
    return assets.filter((a) => Number(a.userId) === Number(user?.id));
    return assets.filter((a) => Number(a.ownerId ?? a.userId) === Number(user?.id));
  }, [assets, isOwnerScoped, user?.id]);

  const userRequests = useMemo(() => {
    return buildVerificationRequests({
      assets: userAssets,
      identities: userIdentities,
      credentials: userCredentials,
      users: user ? [user] : [],
    });
  }, [user, userAssets, userIdentities, userCredentials]);

  const documentRequests = useMemo(
    () => userRequests.filter((r) => r.sourceType === "ASSET"),
    [userRequests]
  );

  // Strict real metrics separating uploads from issuer-verified documents & credentials
  const metrics = useMemo(() => {
    const uploadedCount = userAssets.length;
    const verifiedDocs = documentRequests.filter((r) => r.requestStatus === "VERIFIED").length;
    const pendingRequests = userRequests.filter((r) =>
      [
        "SUBMITTED",
        "PENDING",
        "AUTOMATED_CHECK",
        "ISSUER_REVIEW",
        "ADDITIONAL_EVIDENCE_REQUIRED",
        "ESCALATED",
      ].includes(r.requestStatus)
    ).length;
    const rejectedDocs = userRequests.filter((r) => r.requestStatus === "REJECTED").length;
    const activeCredentials = userCredentials.filter((c) => c.status === "ACTIVE").length;
    const revokedCredentials = userCredentials.filter((c) => c.status === "REVOKED").length;
    const primaryIdentity = userIdentities[0] || null;

    return {
      uploadedCount,
      verifiedDocs,
      pendingRequests,
      rejectedDocs,
      activeCredentials,
      revokedCredentials,
      primaryIdentity,
    };
  }, [userAssets, documentRequests, userRequests, userCredentials, userIdentities]);

  // 7-state breakdown for transparent owner status distinction
  const lifecycleDistribution = useMemo(() => {
    const uploadedUnverified = documentRequests.filter((r) =>
      ["DRAFT", "SUBMITTED"].includes(r.requestStatus)
    ).length;
    const pendingReview = userRequests.filter((r) =>
      ["PENDING", "AUTOMATED_CHECK", "ADDITIONAL_EVIDENCE_REQUIRED", "ESCALATED"].includes(
        r.requestStatus
      )
    ).length;
    const underIssuerReview = userRequests.filter(
      (r) => r.requestStatus === "ISSUER_REVIEW"
    ).length;
    const verified = documentRequests.filter((r) => r.requestStatus === "VERIFIED").length;
    const rejected = userRequests.filter((r) => r.requestStatus === "REJECTED").length;
    const issuedCreds = userCredentials.filter((c) => c.status === "ACTIVE").length;
    const revokedCreds = userCredentials.filter((c) => c.status === "REVOKED").length;

    return [
      { name: "Uploaded (Unverified)", value: uploadedUnverified, color: CHART_COLORS.neutral },
      { name: "Pending Verification", value: pendingReview, color: CHART_COLORS.warning },
      { name: "Under Issuer Review", value: underIssuerReview, color: CHART_COLORS.violet },
      { name: "Verified Documents", value: verified, color: CHART_COLORS.success },
      { name: "Rejected", value: rejected, color: CHART_COLORS.error },
      { name: "Active Credentials", value: issuedCreds, color: CHART_COLORS.blue },
      { name: "Revoked Credentials", value: revokedCreds, color: "#991B1B" },
    ];
  }, [documentRequests, userRequests, userCredentials]);

  const totalLifecycleItems = lifecycleDistribution.reduce((sum, item) => sum + item.value, 0);

  // Activity timeline from real documents and audit logs
  const activityOverTime = useMemo(() => {
    const now = new Date();
    const start = startOfDay(subDays(now, rangeDays - 1));
    const buckets: Record<string, { label: string; documents: number; events: number }> = {};

    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = subDays(now, i);
      const key = format(d, "yyyy-MM-dd");
      buckets[key] = {
        label: format(d, "MMM d"),
        documents: 0,
        events: 0,
      };
    }

    userAssets.forEach((a) => {
      if (!a.createdAt) return;
      const d = new Date(a.createdAt);
      if (isAfter(d, start) || format(d, "yyyy-MM-dd") === format(start, "yyyy-MM-dd")) {
        const key = format(d, "yyyy-MM-dd");
        if (buckets[key]) buckets[key].documents += 1;
      }
    });

    auditLogs.forEach((l) => {
      if (!l.timestamp) return;
      if (isOwnerScoped && l.username !== user?.username && l.username !== "user") return;
      const d = new Date(l.timestamp);
      if (isAfter(d, start) || format(d, "yyyy-MM-dd") === format(start, "yyyy-MM-dd")) {
        const key = format(d, "yyyy-MM-dd");
        if (buckets[key]) buckets[key].events += 1;
      }
    });

    return Object.values(buckets);
  }, [userAssets, auditLogs, rangeDays, isOwnerScoped, user?.username]);

  const categoryDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    userAssets.forEach((a) => {
      const cat = formatCategoryLabel(a.assetType);
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [userAssets]);

  const heatmapData = useMemo(() => {
    const counts: Record<string, number> = {};
    auditLogs.forEach((log) => {
      if (!log.timestamp) return;
      const date = format(new Date(log.timestamp), "yyyy-MM-dd");
      counts[date] = (counts[date] || 0) + 1;
    });
    return Object.entries(counts).map(([date, count]) => ({ date, count }));
  }, [auditLogs]);

  const recentActivity = useMemo(() => {
    return [...auditLogs]
      .filter((l) => !isOwnerScoped || l.username === user?.username || l.username === "user")
      .sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
      )
      .slice(0, 6);
  }, [auditLogs, isOwnerScoped, user?.username]);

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
        title="Personal Identity Overview"
        description={`Document owner workspace for ${user?.fullName || "User"} — submit documents, monitor issuer verification, and manage digital credentials`}
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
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
              <span>Upload Document</span>
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      {/* Ownership Principle Banner */}
      <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs">
        <Info className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          <strong className="text-slate-900 dark:text-slate-100">
            Verification Trust Policy:
          </strong>{" "}
          Uploading a document stores its record and hash, but does not automatically prove
          ownership or authenticity. Authorized institutional issuers establish trust through
          verification before issuing a digital credential.
        </p>
      </div>

      {/* Personal Identity Banner */}
      <SectionCard
        title="Personal Identity (DID)"
        subtitle="Your cryptographic identity binding documents and issued credentials"
        headerActions={
          <button
            type="button"
            onClick={() => onNavigate?.("identity")}
            className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
          >
            Manage Identity
          </button>
        }
      >
        {loading ? (
          <div className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
        ) : metrics.primaryIdentity ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Decentralized ID</span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5 block truncate">
                {metrics.primaryIdentity.did}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Wallet Address</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 block">
                {formatHash(metrics.primaryIdentity.walletAddress, 10, 6)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Issuer Verification
              </span>
              <div className="mt-0.5">
                <StatusIndicator status={metrics.primaryIdentity.verificationStatus || "PENDING"} />
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Identity State</span>
              <div className="mt-0.5">
                <StatusIndicator status={metrics.primaryIdentity.identityStatus || "ACTIVE"} />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-400">
              <Fingerprint className="w-4 h-4 text-slate-400" />
              <span>No decentralized identity (DID) registered for your account yet.</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("identity")}
              className="text-xs font-medium text-[#3B82F6] hover:underline shrink-0"
            >
              Register Identity
            </button>
          </div>
        )}
      </SectionCard>

      {/* Owner KPI Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          label="Total Uploaded Documents"
          value={metrics.uploadedCount}
          supportingText="Files submitted to vault"
          loading={loading}
          onClick={() => onNavigate?.("assets")}
        />
        <KpiCard
          label="Verified Documents"
          value={metrics.verifiedDocs}
          supportingText="Issuer-approved records"
          tone="success"
          loading={loading}
          onClick={() => onNavigate?.("user-requests")}
        />
        <KpiCard
          label="Pending Requests"
          value={metrics.pendingRequests}
          supportingText="Awaiting issuer verification"
          tone={metrics.pendingRequests > 0 ? "warning" : "default"}
          loading={loading}
          onClick={() => onNavigate?.("user-requests")}
        />
        <KpiCard
          label="Rejected Documents"
          value={metrics.rejectedDocs}
          supportingText="Requires resubmission or review"
          tone={metrics.rejectedDocs > 0 ? "error" : "default"}
          loading={loading}
          onClick={() => onNavigate?.("user-requests")}
        />
        <KpiCard
          label="Active Credentials"
          value={metrics.activeCredentials}
          supportingText={
            metrics.revokedCredentials > 0
              ? `${metrics.revokedCredentials} revoked`
              : "Ready for sharing"
          }
          tone="info"
          loading={loading}
          onClick={() => onNavigate?.("credentials")}
        />
      </div>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Upload Document",
            icon: Upload,
            color: "text-[#3B82F6]",
            onClick: () => onNavigate?.("assets", { openUpload: true }),
          },
          {
            label: "Verification Requests",
            icon: ClipboardList,
            color: "text-[#8B5CF6]",
            onClick: () => onNavigate?.("user-requests"),
          },
          {
            label: "My Digital Credentials",
            icon: Award,
            color: "text-[#16A34A]",
            onClick: () => onNavigate?.("credentials"),
          },
          {
            label: "Verify Document / Credential",
            icon: ShieldCheck,
            color: "text-[#06B6D4]",
            onClick: () => onNavigate?.("public-verify"),
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="flex items-center justify-between gap-2 px-4 py-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 ${action.color} shrink-0`} />
                <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {action.label}
                </span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard
          title="Document & Activity Timeline"
          subtitle={`Uploaded documents and account activity over the last ${rangeDays} days`}
          className="lg:col-span-2"
          headerActions={
            <div className="inline-flex items-center bg-slate-100 dark:bg-[#0B1220] p-0.5 rounded-md border border-slate-200 dark:border-slate-800">
              {([7, 30, 90] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    rangeDays === days
                      ? "bg-white dark:bg-[#182235] text-slate-900 dark:text-slate-50 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          }
        >
          {loading ? (
            <div className="h-64 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activityOverTime}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke={axisTickColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    stroke={axisTickColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="events"
                    name="Activity Events"
                    stroke={CHART_COLORS.cyan}
                    fill={CHART_COLORS.cyan}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="documents"
                    name="Documents Uploaded"
                    stroke={CHART_COLORS.blue}
                    fill={CHART_COLORS.blue}
                    fillOpacity={0.16}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        {/* Distinct 7-State Breakdown */}
        <SectionCard
          title="Verification & Credential States"
          subtitle="Separated view across uploads, issuer reviews, and issued credentials"
        >
          {loading ? (
            <div className="h-64 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
          ) : totalLifecycleItems === 0 ? (
            <EmptyState
              title="No verification items"
              description="Upload a document or request verification to see lifecycle breakdown."
            />
          ) : (
            <div className="flex flex-col justify-between h-full">
              <div className="h-44 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={lifecycleDistribution.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={68}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {lifecycleDistribution
                        .filter((d) => d.value > 0)
                        .map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                    {totalLifecycleItems}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Tracked States
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                {lifecycleDistribution.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-600 dark:text-slate-300 truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Documents & Separated Verification Status Table */}
      <SectionCard
        title="My Documents & Verification Status"
        subtitle="Document upload state, issuer verification status, and issued credential status are tracked independently"
        headerActions={
          <button
            type="button"
            onClick={() => onNavigate?.("user-requests")}
            className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
          >
            View all requests
          </button>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Document</th>
                <th className="px-4 py-3">Upload State</th>
                <th className="px-4 py-3">Verification Request</th>
                <th className="px-4 py-3">Credential</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={4} columns={6} />
              ) : documentRequests.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={<FileText className="w-5 h-5" />}
                      title="No documents submitted yet"
                      description="Upload an identity document to begin the issuer verification workflow."
                      action={
                        <button
                          type="button"
                          onClick={() => onNavigate?.("assets", { openUpload: true })}
                          className="px-3.5 py-2 bg-[#3B82F6] hover:bg-blue-600 text-white rounded-md text-xs font-medium"
                        >
                          Upload Document
                        </button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                documentRequests.slice(0, 6).map((req) => (
                  <tr
                    key={req.requestId}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {req.documentTitle}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {req.assetCode} · {formatCategoryLabel(req.documentType)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {req.requestStatus === "VERIFIED" ? "Registered" : "Uploaded (Unverified)"}
                    </td>
                    <td className="px-4 py-3">
                      <LifecycleStatusIndicator state={req.requestStatus} />
                    </td>
                    <td className="px-4 py-3">
                      {req.credentialStatus === "ACTIVE" ? (
                        <StatusIndicator status="ACTIVE" label="Issued" />
                      ) : req.credentialStatus === "REVOKED" ? (
                        <StatusIndicator status="REVOKED" label="Revoked" />
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">Not Issued</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {format(new Date(req.submissionDate), "MMM d, yyyy")}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate?.("user-requests")}
                        className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline mr-3"
                      >
                        Track
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate?.("verify-asset", {
                            verifyAssetId: req.assetCode || String(req.sourceId),
                          })
                        }
                        className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50"
                      >
                        Check Hash
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Secondary Row: Category Breakdown & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          title="Document Categories"
          subtitle="Distribution of your uploaded documents by type"
        >
          {loading ? (
            <div className="h-52 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
          ) : categoryDistribution.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="w-5 h-5" />}
              title="No document categories"
              description="Uploaded documents will be grouped by category here."
            />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryDistribution}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    stroke={axisTickColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={125}
                    stroke={axisTickColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    name="Documents"
                    fill={CHART_COLORS.blue}
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recent Activity"
          subtitle="Latest recorded submissions, verifications, and security events"
          headerActions={
            <button
              type="button"
              onClick={() => onNavigate?.("audit")}
              className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
            >
              View full log
            </button>
          }
          noPadding
        >
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse"
                />
              ))}
            </div>
          ) : recentActivity.length === 0 ? (
            <EmptyState
              title="No recent activity"
              description="Document uploads and verification actions will be logged here."
            />
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recentActivity.map((event) => (
                <div
                  key={event.id}
                  className="px-5 py-3 flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {formatCategoryLabel(event.action)}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {event.entityType} #{event.entityId}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                      {event.timestamp
                        ? format(new Date(event.timestamp), "MMM d, yyyy HH:mm")
                        : "—"}
                    </p>
                  </div>
                  <StatusIndicator status={event.result || "SUCCESS"} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Activity Distribution Heatmap"
        subtitle="Six-month record of workspace activity"
      >
        <ActivityHeatmap data={heatmapData} />
      </SectionCard>
    </div>
  );
}
