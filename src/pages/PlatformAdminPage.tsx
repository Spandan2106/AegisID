import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useTheme } from "../context/ThemeContext";
import { useNotification } from "../context/NotificationContext";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  RefreshCw,
  Building2,
  Plus,
  Search,
  AlertTriangle,
  ShieldAlert,
  Users,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  TableSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";
import {
  BackendIntegrationNotice,
  LifecycleStatusIndicator,
} from "../components/ui/VerificationLifecycle";
import { buildVerificationRequests } from "../utils/roleWorkspace";

interface PlatformAdminPageProps {
  mode: "overview" | "institutions" | "monitoring";
  onNavigate?: (tab: string) => void;
  onOpenReview?: (requestId: string) => void;
}

export function PlatformAdminPage({
  mode,
  onNavigate,
  onOpenReview,
}: PlatformAdminPageProps) {
  const { isDark } = useTheme();
  const { showNotification } = useNotification();

  const [users, setUsers] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchOrg, setSearchOrg] = useState("");
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [orgForm, setOrgForm] = useState({ name: "", code: "", country: "" });
  const [creatingOrg, setCreatingOrg] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, orgs, depts, apps, ids, creds, assetList, logs] = await Promise.all([
        api.get("/users").catch(() => []),
        api.get("/organizations").catch(() => []),
        api.get("/departments").catch(() => []),
        api.get("/applications").catch(() => []),
        api.get("/identities").catch(() => []),
        api.get("/credentials").catch(() => []),
        api.get("/assets").catch(() => []),
        api.get("/audit").catch(() => []),
      ]);
      setUsers(Array.isArray(u) ? u : []);
      setOrganizations(Array.isArray(orgs) ? orgs : []);
      setDepartments(Array.isArray(depts) ? depts : []);
      setApplications(Array.isArray(apps) ? apps : []);
      setIdentities(Array.isArray(ids) ? ids : []);
      setCredentials(Array.isArray(creds) ? creds : []);
      setAssets(Array.isArray(assetList) ? assetList : []);
      setAuditLogs(Array.isArray(logs) ? logs : []);
    } catch (err: any) {
      setError(err?.message || "Failed to load platform governance data.");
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

  const failedAuditLogs = useMemo(
    () => auditLogs.filter((l) => (l.result || "").toUpperCase() === "FAILED"),
    [auditLogs]
  );

  const conflictRequests = useMemo(
    () => requests.filter((r) => r.hasConflict),
    [requests]
  );

  const activeIssuers = useMemo(
    () =>
      users.filter(
        (u) => (u.role === "ISSUER" || u.role === "VERIFIER") && u.status === "ACTIVE"
      ),
    [users]
  );

  const pendingApprovals = useMemo(
    () => applications.filter((a) => a.status === "PENDING"),
    [applications]
  );

  const enrichedOrgs = useMemo(() => {
    return organizations.map((org) => {
      const orgUsers = users.filter((u) => Number(u.organizationId) === Number(org.id));
      const orgReviewers = orgUsers.filter(
        (u) => u.role === "ISSUER" || u.role === "VERIFIER" || u.role === "ADMIN"
      );
      const orgDepts = departments.filter((d) => Number(d.organizationId) === Number(org.id));
      return {
        ...org,
        userCount: orgUsers.length,
        reviewerCount: orgReviewers.length,
        issuerAuthorized: orgReviewers.some((r) => r.role === "ISSUER"),
        departments: orgDepts,
      };
    });
  }, [organizations, users, departments]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingOrg(true);
    try {
      await api.post("/organizations", orgForm);
      showNotification(
        "success",
        "Institution Registered",
        `${orgForm.name} (${orgForm.code}) has been registered.`
      );
      setShowCreateOrg(false);
      setOrgForm({ name: "", code: "", country: "" });
      await load();
    } catch (err: any) {
      showNotification("error", "Registration Failed", err?.message || "Could not create institution.");
    } finally {
      setCreatingOrg(false);
    }
  };

  const axisTickColor = isDark ? "#94A3B8" : "#64748B";
  const gridStroke = isDark ? "#1F2937" : "#E2E8F0";
  const tooltipStyle = {
    backgroundColor: isDark ? "#182235" : "#FFFFFF",
    borderColor: isDark ? "#334155" : "#E2E8F0",
    color: isDark ? "#F8FAFC" : "#0F172A",
    borderRadius: "6px",
    fontSize: "12px",
  };

  /* ============================================================================
     VIEW 1: PLATFORM OVERVIEW
  ============================================================================ */
  if (mode === "overview") {
    const registrySummaryChart = [
      { category: "Users", count: users.length },
      { category: "Institutions", count: organizations.length },
      { category: "Identities", count: identities.length },
      { category: "Documents", count: assets.length },
      { category: "Credentials", count: credentials.length },
    ];

    const suspiciousCount = failedAuditLogs.length + conflictRequests.length;

    return (
      <div className="space-y-6 pb-8">
        <PageHeader
          title="Platform Administration Overview"
          description="Global oversight across registered institutions, authorized issuers, verification activity, and security risk indicators"
          actions={
            <>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.("platform-institutions")}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Manage Institutions</span>
              </button>
            </>
          }
        />

        {error && <ErrorState message={error} onRetry={load} />}

        {/* 6 Required Global Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <KpiCard
            label="Registered Users"
            value={users.length}
            supportingText="All platform accounts"
            loading={loading}
            onClick={() => onNavigate?.("admin")}
          />
          <KpiCard
            label="Registered Institutions"
            value={organizations.length}
            supportingText={`${departments.length} departments`}
            loading={loading}
            onClick={() => onNavigate?.("platform-institutions")}
          />
          <KpiCard
            label="Active Issuers"
            value={activeIssuers.length}
            supportingText="Issuers & verifiers"
            tone="success"
            loading={loading}
            onClick={() => onNavigate?.("admin")}
          />
          <KpiCard
            label="Verification Requests"
            value={requests.length}
            supportingText={`${requests.filter((r) => r.requestStatus === "VERIFIED").length} verified`}
            tone="info"
            loading={loading}
            onClick={() => onNavigate?.("issuer-queue")}
          />
          <KpiCard
            label="Pending Approvals"
            value={pendingApprovals.length}
            supportingText="Access applications"
            tone={pendingApprovals.length > 0 ? "warning" : "default"}
            loading={loading}
            onClick={() => onNavigate?.("admin")}
          />
          <KpiCard
            label="Risk & Conflict Signals"
            value={suspiciousCount}
            supportingText={`${failedAuditLogs.length} failed · ${conflictRequests.length} conflicts`}
            tone={suspiciousCount > 0 ? "error" : "default"}
            loading={loading}
            onClick={() => onNavigate?.("platform-monitoring")}
          />
        </div>

        {/* Platform Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SectionCard
            title="Global Registry Volume"
            subtitle="Live counts across core platform entities"
          >
            {loading ? (
              <div className="h-56 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={registrySummaryChart}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="category"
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
                      name="Records"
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
            title="Institution Personnel Distribution"
            subtitle="Registered users and authorized reviewers per institution"
          >
            {loading ? (
              <div className="h-56 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
            ) : enrichedOrgs.length === 0 ? (
              <EmptyState
                title="No institutions registered"
                description="Register an institution to monitor global distribution."
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={enrichedOrgs.map((o) => ({
                      code: o.code || o.name,
                      Users: o.userCount,
                      Reviewers: o.reviewerCount,
                    }))}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="code"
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
                    <Bar dataKey="Users" fill="#3B82F6" radius={[3, 3, 0, 0]} barSize={22} />
                    <Bar dataKey="Reviewers" fill="#16A34A" radius={[3, 3, 0, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Pending Access Applications Snapshot */}
        <SectionCard
          title="Pending Access Approvals"
          subtitle="User and organizational onboarding requests awaiting Platform Admin decision"
          headerActions={
            <button
              type="button"
              onClick={() => onNavigate?.("admin")}
              className="text-xs font-medium text-[#3B82F6] hover:underline inline-flex items-center gap-1"
            >
              <span>Manage in User Approvals</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          }
          noPadding
        >
          {pendingApprovals.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-5 h-5" />}
              title="No pending access applications"
              description="All submitted onboarding applications have been processed."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3">Applicant</th>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {pendingApprovals.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-[#182235]/50">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {app.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {app.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                        @{app.username}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                        {app.notes || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums">
                        {app.createdAt ? format(new Date(app.createdAt), "MMM d, yyyy") : "—"}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusIndicator status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>
    );
  }

  /* ============================================================================
     VIEW 2: INSTITUTION MANAGEMENT & APPROVAL
  ============================================================================ */
  if (mode === "institutions") {
    const filteredOrgs = enrichedOrgs.filter((o) => {
      const q = searchOrg.trim().toLowerCase();
      if (!q) return true;
      return (
        o.name?.toLowerCase().includes(q) ||
        o.code?.toLowerCase().includes(q) ||
        o.country?.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6 pb-8">
        <PageHeader
          title="Institution Management"
          description="Directory of registered organizations, issuer authorization status, departments, and reviewer rosters"
          actions={
            <>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateOrg(true)}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Institution</span>
              </button>
            </>
          }
        />

        {error && <ErrorState message={error} onRetry={load} />}

        <BackendIntegrationNotice
          title="Institution Approval & Suspension Policy"
          description="Registering new institutions uses the live POST /api/organizations endpoint. Institution approval/suspension state transitions and suspension audit history require dedicated backend endpoints and are intentionally not simulated."
          endpointHint="PUT /api/organizations/:id/approve, PUT /api/organizations/:id/suspend"
        />

        <SectionCard
          title="Registered Institutions"
          subtitle="Registration details, verification posture, issuer authorization, and assigned reviewers"
          noPadding
          headerActions={
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchOrg}
                onChange={(e) => setSearchOrg(e.target.value)}
                placeholder="Search institution or code..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-56"
              />
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3">Institution</th>
                  <th className="px-4 py-3">Jurisdiction</th>
                  <th className="px-4 py-3">Departments</th>
                  <th className="px-4 py-3">Issuer Authorization</th>
                  <th className="px-4 py-3">Reviewers / Users</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {loading ? (
                  <TableSkeleton rows={4} columns={6} />
                ) : filteredOrgs.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={<Building2 className="w-5 h-5" />}
                        title="No institutions found"
                        description="Register an institution to manage organizational issuers."
                      />
                    </td>
                  </tr>
                ) : (
                  filteredOrgs.map((org) => (
                    <tr
                      key={org.id}
                      className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {org.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Code: {org.code} · ORG-{org.id}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {org.country || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {org.departments.length > 0
                          ? org.departments.map((d: any) => d.name).join(", ")
                          : "None"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusIndicator
                          status={org.issuerAuthorized ? "ACTIVE" : "PENDING"}
                          label={org.issuerAuthorized ? "Issuer Authorized" : "No Issuer Assigned"}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {org.reviewerCount} reviewers · {org.userCount} total
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusIndicator status={org.status || "ACTIVE"} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <Modal
          isOpen={showCreateOrg}
          onClose={() => !creatingOrg && setShowCreateOrg(false)}
          title="Register New Institution"
          subtitle="Add an organization to the AegisID directory"
          size="md"
        >
          <form onSubmit={handleCreateOrg} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Institution Name
              </label>
              <input
                type="text"
                required
                value={orgForm.name}
                onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                placeholder="Federal Registry Authority"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Institution Code
                </label>
                <input
                  type="text"
                  required
                  value={orgForm.code}
                  onChange={(e) => setOrgForm({ ...orgForm, code: e.target.value.toUpperCase() })}
                  placeholder="FRA"
                  className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Country / Jurisdiction
                </label>
                <input
                  type="text"
                  required
                  value={orgForm.country}
                  onChange={(e) => setOrgForm({ ...orgForm, country: e.target.value })}
                  placeholder="Switzerland"
                  className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateOrg(false)}
                className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingOrg}
                className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
              >
                {creatingOrg ? "Registering..." : "Register Institution"}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  /* ============================================================================
     VIEW 3: SUSPICIOUS ACTIVITY & DISPUTE MONITORING
  ============================================================================ */
  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Risk, Suspicious Activity & Dispute Monitoring"
        description="Real-time security monitoring derived from failed authentication/audit events and competing document ownership conflicts"
        actions={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Signals</span>
          </button>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Failed Security Events"
          value={failedAuditLogs.length}
          supportingText="From immutable audit logs"
          tone={failedAuditLogs.length > 0 ? "error" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Active Document Conflicts"
          value={conflictRequests.length}
          supportingText="Competing or duplicate claims"
          tone={conflictRequests.length > 0 ? "warning" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Suspended / Revoked Records"
          value={
            identities.filter((i) => i.identityStatus !== "ACTIVE").length +
            credentials.filter((c) => c.status === "REVOKED").length +
            assets.filter((a) => a.status === "SUSPENDED").length
          }
          supportingText="Identities, credentials & documents"
          loading={loading}
        />
      </div>

      {/* Document Conflict & Dispute Oversight */}
      <SectionCard
        title="Document Conflict & Ownership Dispute Queue"
        subtitle="Competing submissions require evidence-based issuer adjudication—never automatic first-upload-wins rejection"
        noPadding
      >
        {conflictRequests.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="No active document conflicts detected"
            description="Duplicate hashes or competing document ownership submissions across accounts will appear here automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3">Request ID</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Related References</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {conflictRequests.map((req) => (
                  <tr key={req.requestId} className="hover:bg-slate-50 dark:hover:bg-[#182235]/50">
                    <td className="px-5 py-3 font-mono font-medium text-slate-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                        {req.requestId}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                      {req.applicantName}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {req.documentTitle}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">
                      {req.relatedConflictIds.join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <LifecycleStatusIndicator state={req.requestStatus} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenReview?.(req.requestId)}
                        className="text-xs font-medium text-[#3B82F6] hover:underline"
                      >
                        Inspect Case
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Suspicious Activity Feed (Failed Audit Events) */}
      <SectionCard
        title="Suspicious Activity & Failed Audit Events"
        subtitle="Failed authentication attempts and rejected operations recorded by the backend"
        noPadding
      >
        {failedAuditLogs.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="w-5 h-5" />}
            title="No failed security events recorded"
            description="Failed logins, denied operations, and security anomalies from /api/audit will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3">Event ID</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">IP Reference</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-5 py-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {failedAuditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-[#182235]/50">
                    <td className="px-5 py-3 font-mono text-slate-600 dark:text-slate-400">
                      EVT-{log.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {log.username}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {formatCategoryLabel(log.action)}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">
                      {log.ipAddress || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums">
                      {log.timestamp ? format(new Date(log.timestamp), "MMM d, yyyy HH:mm") : "—"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <StatusIndicator status="FAILED" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <BackendIntegrationNotice
        title="Formal Dispute Case Workflow"
        description="Conflict detection and failed audit alerts above use real backend data. Formal dispute ticket assignment, arbitrator notes, and automated anomaly scoring require future backend endpoints."
        endpointHint="GET/POST /api/disputes, GET /api/security/alerts"
      />
    </div>
  );
}
