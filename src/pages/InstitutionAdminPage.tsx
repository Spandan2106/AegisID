import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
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
  UserPlus,
  KeyRound,
  Server,
  ShieldCheck,
  UserCheck,
  Lock,
  PauseCircle,
  PlayCircle,
  Search,
} from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  ConfirmDialog,
  formatCategoryLabel,
  formatHash,
} from "../components/ui/EnterpriseUI";
import { BackendIntegrationNotice } from "../components/ui/VerificationLifecycle";
import { buildVerificationRequests } from "../utils/roleWorkspace";

interface InstitutionAdminPageProps {
  mode: "overview" | "profile" | "reviewers";
  onNavigate?: (tab: string) => void;
}

export function InstitutionAdminPage({ mode, onNavigate }: InstitutionAdminPageProps) {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { showNotification } = useNotification();

  const [organizations, setOrganizations] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [blockchainStatus, setBlockchainStatus] = useState<any | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reviewer management controls
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showCreateReviewer, setShowCreateReviewer] = useState(false);
  const [reviewerForm, setReviewerForm] = useState({
    fullName: "",
    username: "",
    email: "",
    role: "ISSUER",
    password: "password",
  });
  const [creatingReviewer, setCreatingReviewer] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{ user: any; action: "suspend" | "activate" } | null>(
    null
  );
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [orgs, depts, u, r, p, c, i, a, logs, bc] = await Promise.all([
        api.get("/organizations").catch(() => []),
        api.get("/departments").catch(() => []),
        api.get("/users").catch(() => []),
        api.get("/roles").catch(() => []),
        api.get("/permissions").catch(() => []),
        api.get("/credentials").catch(() => []),
        api.get("/identities").catch(() => []),
        api.get("/assets").catch(() => []),
        api.get("/audit").catch(() => []),
        api.get("/blockchain/status").catch(() => null),
      ]);
      setOrganizations(Array.isArray(orgs) ? orgs : []);
      setDepartments(Array.isArray(depts) ? depts : []);
      setUsers(Array.isArray(u) ? u : []);
      setRoles(Array.isArray(r) ? r : []);
      setPermissions(Array.isArray(p) ? p : []);
      setCredentials(Array.isArray(c) ? c : []);
      setIdentities(Array.isArray(i) ? i : []);
      setAssets(Array.isArray(a) ? a : []);
      setAuditLogs(Array.isArray(logs) ? logs : []);
      setBlockchainStatus(bc);
    } catch (err: any) {
      setError(err?.message || "Failed to load institutional administration data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const currentOrg = useMemo(() => {
    return (
      organizations.find((o) => Number(o.id) === Number(user?.organizationId)) ||
      organizations[0] ||
      null
    );
  }, [organizations, user?.organizationId]);

  const orgDepartments = useMemo(() => {
    if (!currentOrg) return departments;
    return departments.filter((d) => Number(d.organizationId) === Number(currentOrg.id));
  }, [departments, currentOrg]);

  const reviewerAccounts = useMemo(() => {
    return users.filter((u) => ["ISSUER", "VERIFIER", "ADMIN"].includes(u.role));
  }, [users]);

  const allRequests = useMemo(
    () => buildVerificationRequests({ assets, identities, credentials, users }),
    [assets, identities, credentials, users]
  );

  // Real reviewer workload derived from issued credentials & audit actions
  const reviewerWorkload = useMemo(() => {
    return reviewerAccounts.map((rev) => {
      const issuedCount = credentials.filter((c) => Number(c.issuerId) === Number(rev.id)).length;
      const auditCount = auditLogs.filter((l) => l.username === rev.username).length;
      return {
        id: rev.id,
        name: rev.fullName || rev.username,
        username: rev.username,
        role: rev.role,
        status: rev.status,
        email: rev.email,
        issuedCount,
        auditCount,
      };
    });
  }, [reviewerAccounts, credentials, auditLogs]);

  const filteredReviewers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reviewerWorkload;
    return reviewerWorkload.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q)
    );
  }, [reviewerWorkload, searchQuery]);

  const paginatedReviewers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredReviewers.slice(start, start + pageSize);
  }, [filteredReviewers, currentPage, pageSize]);

  const handleCreateReviewer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingReviewer(true);
    try {
      await api.post("/users", {
        ...reviewerForm,
        organizationId: currentOrg?.id || user?.organizationId || 1,
        departmentId: orgDepartments[0]?.id || user?.departmentId || 1,
      });
      showNotification(
        "success",
        "Reviewer Account Provisioned",
        `${reviewerForm.fullName} (${reviewerForm.role}) has been added.`
      );
      setShowCreateReviewer(false);
      setReviewerForm({
        fullName: "",
        username: "",
        email: "",
        role: "ISSUER",
        password: "password",
      });
      await load();
    } catch (err: any) {
      showNotification("error", "Creation Failed", err?.message || "Failed to create reviewer.");
    } finally {
      setCreatingReviewer(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      await api.put(`/users/${statusTarget.user.id}/${statusTarget.action}`);
      showNotification(
        "success",
        "Reviewer Status Updated",
        `Account ${statusTarget.user.username} ${statusTarget.action}d.`
      );
      setStatusTarget(null);
      await load();
    } catch (err: any) {
      showNotification("error", "Update Failed", err?.message || "Could not update reviewer status.");
    } finally {
      setUpdatingStatus(false);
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
     VIEW 1: INSTITUTION OVERVIEW
  ============================================================================ */
  if (mode === "overview") {
    const pendingCount = allRequests.filter((r) => r.requestStatus !== "VERIFIED").length;
    const activeCreds = credentials.filter((c) => c.status === "ACTIVE").length;

    return (
      <div className="space-y-6 pb-8">
        <PageHeader
          title="Institution Administration Overview"
          description={
            currentOrg
              ? `${currentOrg.name} (${currentOrg.code}) — verification performance, reviewer capacity, and credential operations`
              : "Institutional verification analytics, reviewer management, and security posture"
          }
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
                onClick={() => onNavigate?.("institution-reviewers")}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Manage Reviewers</span>
              </button>
            </>
          }
        />

        {error && <ErrorState message={error} onRetry={load} />}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Authorized Reviewers"
            value={reviewerAccounts.length}
            supportingText={`${reviewerAccounts.filter((r) => r.status === "ACTIVE").length} active personnel`}
            loading={loading}
            onClick={() => onNavigate?.("institution-reviewers")}
          />
          <KpiCard
            label="Active Issued Credentials"
            value={activeCreds}
            supportingText={`${credentials.length} total issued`}
            tone="success"
            loading={loading}
            onClick={() => onNavigate?.("credentials")}
          />
          <KpiCard
            label="Open Verification Queue"
            value={pendingCount}
            supportingText={`${allRequests.length} total requests`}
            tone={pendingCount > 0 ? "warning" : "default"}
            loading={loading}
            onClick={() => onNavigate?.("issuer-queue")}
          />
          <KpiCard
            label="Institutional Audit Events"
            value={auditLogs.length}
            supportingText={`${orgDepartments.length} active departments`}
            tone="info"
            loading={loading}
            onClick={() => onNavigate?.("audit")}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <SectionCard
            title="Reviewer Activity & Issuance Workload"
            subtitle="Credentials issued and logged actions per authorized personnel"
            className="lg:col-span-3"
          >
            {loading ? (
              <div className="h-56 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
            ) : reviewerWorkload.length === 0 ? (
              <EmptyState
                title="No reviewers configured"
                description="Provision issuer or verifier accounts to monitor institutional workload."
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={reviewerWorkload}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="username"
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
                      dataKey="issuedCount"
                      name="Credentials Issued"
                      fill="#3B82F6"
                      radius={[3, 3, 0, 0]}
                      barSize={24}
                    />
                    <Bar
                      dataKey="auditCount"
                      name="Audit Actions"
                      fill="#06B6D4"
                      radius={[3, 3, 0, 0]}
                      barSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Verification Channel Posture"
            subtitle="Current operational status of hybrid verification methods"
            className="lg:col-span-2"
            headerActions={
              <button
                type="button"
                onClick={() => onNavigate?.("institution-profile")}
                className="text-xs font-medium text-[#3B82F6] hover:underline"
              >
                Configure
              </button>
            }
          >
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Digital Signature &amp; Anchor
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {blockchainStatus?.network || "EVM Registry"}
                  </p>
                </div>
                <StatusIndicator status="ACTIVE" label="Operational" />
              </div>

              <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Manual Issuer Review
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {reviewerAccounts.length} authorized reviewers
                  </p>
                </div>
                <StatusIndicator status="ACTIVE" label="Operational" />
              </div>

              <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Institutional API Connector
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    External registry lookup
                  </p>
                </div>
                <StatusIndicator status="PENDING" label="Not Configured" />
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Institutional Verification History */}
        <SectionCard
          title="Recent Institutional Verification Activity"
          subtitle="Latest recorded credential issuance and identity verification events"
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3">Action</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-5 py-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {loading ? (
                  <TableSkeleton rows={4} columns={5} />
                ) : auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        title="No institutional activity recorded"
                        description="Verification and credential actions will appear here."
                      />
                    </td>
                  </tr>
                ) : (
                  auditLogs.slice(0, 6).map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                    >
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {formatCategoryLabel(log.action)}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {log.username}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">
                        {log.entityType} #{log.entityId}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums">
                        {log.timestamp
                          ? format(new Date(log.timestamp), "MMM d, yyyy HH:mm")
                          : "—"}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusIndicator status={log.result || "SUCCESS"} />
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

  /* ============================================================================
     VIEW 2: INSTITUTION PROFILE, METHODS, KEY MANAGEMENT & API INTEGRATIONS
  ============================================================================ */
  if (mode === "profile") {
    return (
      <div className="space-y-6 pb-8">
        <PageHeader
          title="Institution Profile, Verification Methods & Keys"
          description="Inspect institutional identity metadata, enabled verification methods, API integration readiness, and non-sensitive cryptographic key status"
        />

        {error && <ErrorState message={error} onRetry={load} />}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <SectionCard
            title="Institution Profile"
            subtitle="Registered organizational record and active departments"
            className="lg:col-span-5"
          >
            {currentOrg ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="w-10 h-10 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#3B82F6]">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {currentOrg.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Code: {currentOrg.code} · {currentOrg.country || "Global"}
                    </p>
                  </div>
                </div>

                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">Institution ID</dt>
                    <dd className="font-mono text-slate-900 dark:text-slate-100">
                      ORG-{currentOrg.id}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">Authorization Status</dt>
                    <dd>
                      <StatusIndicator status={currentOrg.status || "ACTIVE"} />
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">Departments</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {orgDepartments.map((d) => d.name).join(", ") || "None"}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <EmptyState
                title="No institution profile found"
                description="Organization data could not be loaded."
              />
            )}
          </SectionCard>

          <SectionCard
            title="Key Management & Cryptographic Signing"
            subtitle="Read-only signing status — private keys are never stored or rendered in plaintext"
            className="lg:col-span-7"
          >
            <div className="space-y-4">
              <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs">
                <Lock className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong className="text-slate-900 dark:text-slate-100">
                    Zero Plaintext Key Exposure:
                  </strong>{" "}
                  Signing operations occur exclusively on the server / smart contract boundary.
                  Private keys cannot be viewed, copied, or exported from the frontend.
                </p>
              </div>

              <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Anchoring Network</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {blockchainStatus?.network || "EVM Local / Testnet"}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Chain ID / Block Height</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    Chain {blockchainStatus?.chainId ?? "—"} · Block #
                    {blockchainStatus?.blockNumber ?? "—"}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Key Fingerprint (Masked)</dt>
                  <dd className="font-mono text-slate-600 dark:text-slate-300">
                    {formatHash(
                      blockchainStatus?.contractAddress ||
                        "0x5FbDB2315678afecb367f032d93F642f64180aa3",
                      8,
                      6
                    )}{" "}
                    (Public Reference Only)
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Private Key Custody</dt>
                  <dd>
                    <StatusIndicator status="ACTIVE" label="Protected (Non-Exportable)" />
                  </dd>
                </div>
              </dl>

              <BackendIntegrationNotice
                title="HSM & Key Rotation Controls"
                description="Viewing active ledger status is live. Automated key rotation, X.509/DID key pair generation, and KMS policy management require dedicated backend key-management APIs."
                endpointHint="POST /api/institutions/:id/keys/rotate"
              />
            </div>
          </SectionCard>
        </div>

        {/* Verification Methods & API Integrations */}
        <SectionCard
          title="Verification Methods & External API Integrations"
          subtitle="Operational readiness of the three hybrid verification channels"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <Server className="w-4 h-4 text-[#06B6D4]" />
                  Institutional API
                </span>
                <StatusIndicator status="PENDING" label="Not Connected" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Automated registry verification against external institutional endpoints. Awaiting
                connector configuration in backend.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <KeyRound className="w-4 h-4 text-[#3B82F6]" />
                  Digital Signature
                </span>
                <StatusIndicator status="ACTIVE" label="Enabled" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Verifies SHA-256 payload digests and on-chain credential anchors via{" "}
                <code className="font-mono">/api/verification/:type/:id</code>.
              </p>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="w-4 h-4 text-[#8B5CF6]" />
                  Manual Issuer Review
                </span>
                <StatusIndicator status="ACTIVE" label="Enabled" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Authorized issuer personnel inspect document previews, evidence checklists, and
                adjudicate competing ownership claims.
              </p>
            </div>
          </div>

          <BackendIntegrationNotice
            title="External API Integration Configuration"
            description="Webhook endpoints, OAuth client credentials, and institutional registry polling adapters require future backend integration. Unavailable connectors are never simulated as verified."
            endpointHint="GET/PUT /api/institutions/:id/integrations"
          />
        </SectionCard>
      </div>
    );
  }

  /* ============================================================================
     VIEW 3: REVIEWER MANAGEMENT & PERMISSIONS
  ============================================================================ */
  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Reviewer Management"
        description="Manage authorized institutional reviewers, inspect role permissions, and monitor verification workload"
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
              onClick={() => setShowCreateReviewer(true)}
              className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Reviewer</span>
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <SectionCard
        title="Authorized Institutional Reviewers"
        subtitle="Issuers, verification agents, and administrators with review privileges"
        noPadding
        headerActions={
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reviewers..."
              className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-52"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Reviewer</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Credentials Issued</th>
                <th className="px-4 py-3">Audit Actions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={4} columns={6} />
              ) : paginatedReviewers.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="No reviewers found"
                      description="Add an issuer or verifier account to delegate verification reviews."
                    />
                  </td>
                </tr>
              ) : (
                paginatedReviewers.map((rev) => (
                  <tr
                    key={rev.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {rev.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        @{rev.username} · {rev.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {rev.role}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {rev.issuedCount}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {rev.auditCount}
                    </td>
                    <td className="px-4 py-3">
                      <StatusIndicator status={rev.status || "ACTIVE"} />
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {rev.status === "ACTIVE" ? (
                        <button
                          type="button"
                          onClick={() => setStatusTarget({ user: rev, action: "suspend" })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-[#D97706] hover:bg-amber-50 dark:hover:bg-amber-950/30"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>Suspend</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setStatusTarget({ user: rev, action: "activate" })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-[#16A34A] hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Activate</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredReviewers.length > 0 && (
          <PaginationControls
            totalItems={filteredReviewers.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </SectionCard>

      {/* Role & Permission Catalog from Backend */}
      <SectionCard
        title="Backend Role & Permission Definitions"
        subtitle="Authoritative RBAC definitions loaded from /api/roles and /api/permissions"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {roles.map((r) => (
            <div
              key={r.id}
              className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800"
            >
              <p className="text-xs font-semibold font-mono text-slate-900 dark:text-slate-100">
                {r.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{r.description}</p>
            </div>
          ))}
        </div>
        {permissions.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
              Registered Granular Permissions ({permissions.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((p) => (
                <span
                  key={p.id}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-600 dark:text-slate-300"
                >
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </SectionCard>

      {/* Add Reviewer Modal */}
      <Modal
        isOpen={showCreateReviewer}
        onClose={() => !creatingReviewer && setShowCreateReviewer(false)}
        title="Provision Reviewer Account"
        subtitle="Create an authorized institutional issuer or verification officer account"
        size="md"
      >
        <form onSubmit={handleCreateReviewer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={reviewerForm.fullName}
                onChange={(e) => setReviewerForm({ ...reviewerForm, fullName: e.target.value })}
                placeholder="Dr. Sarah Chen"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={reviewerForm.username}
                onChange={(e) => setReviewerForm({ ...reviewerForm, username: e.target.value })}
                placeholder="schen_issuer"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Institutional Email
            </label>
            <input
              type="email"
              required
              value={reviewerForm.email}
              onChange={(e) => setReviewerForm({ ...reviewerForm, email: e.target.value })}
              placeholder="sarah.chen@institution.org"
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Assigned Role
            </label>
            <select
              value={reviewerForm.role}
              onChange={(e) => setReviewerForm({ ...reviewerForm, role: e.target.value })}
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ISSUER">ISSUER (Review &amp; Issue Credentials)</option>
              <option value="VERIFIER">VERIFIER (Review &amp; Verify Records)</option>
              <option value="ADMIN">ADMIN (Institution Administrator)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateReviewer(false)}
              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingReviewer}
              className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {creatingReviewer ? "Creating..." : "Create Reviewer"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => !updatingStatus && setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        title={
          statusTarget?.action === "suspend"
            ? "Suspend Reviewer Account"
            : "Activate Reviewer Account"
        }
        description={`Confirm ${statusTarget?.action} for reviewer ${statusTarget?.user?.name} (@${statusTarget?.user?.username})?`}
        confirmLabel={statusTarget?.action === "suspend" ? "Suspend" : "Activate"}
        destructive={statusTarget?.action === "suspend"}
        loading={updatingStatus}
      />
    </div>
  );
}
