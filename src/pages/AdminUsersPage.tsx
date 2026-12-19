import React, { useEffect, useState, useMemo } from "react";
import { api } from "../api/client";
import { Users, Plus, Eye, EyeOff, Search, RefreshCw, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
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
  CopyButton,
} from "../components/ui/EnterpriseUI";

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showNotification } = useNotification();
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"users" | "applications">("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvedNotice, setApprovedNotice] = useState<{
    username: string;
    password: string;
  } | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    role: "USER",
    organizationId: 1,
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersResult, orgsResult, appsResult] = await Promise.allSettled([
        api.get("/users"),
        api.get("/organizations"),
        api.get("/applications"),
      ]);
      const usersRes = usersResult.status === "fulfilled" ? usersResult.value : [];
      const orgsRes = orgsResult.status === "fulfilled" ? orgsResult.value : [];
      const appsRes = appsResult.status === "fulfilled" ? appsResult.value : [];
      setUsers(Array.isArray(usersRes) ? usersRes : []);
      setOrgs(Array.isArray(orgsRes) ? orgsRes : []);
      setApplications(Array.isArray(appsRes) ? appsRes : []);
      const failures = [
        ["Users", usersResult],
        ["Organizations", orgsResult],
        ["Applications", appsResult],
      ] as const;
      const messages = failures.flatMap(([label, result]) =>
        result.status === "rejected" ? [`${label}: ${result.reason?.message || "Unable to load"}`] : []
      );
      if (messages.length) setError(messages.join("; "));
      if (orgsRes && orgsRes.length > 0) {
        setForm((f) => ({ ...f, organizationId: orgsRes[0].id }));
      }
    } catch (e: any) {
      setError(e.message || "Unable to load user directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, roleFilter]);

  const orgMap = useMemo(() => {
    const map: Record<number, string> = {};
    orgs.forEach((o) => {
      map[o.id] = o.name;
    });
    return map;
  }, [orgs]);

  const handleAction = async (id: number, action: string) => {
    try {
      await api.put(`/users/${id}/${action}`);
      const data = await api.get("/users");
      setUsers(Array.isArray(data) ? data : []);
      showNotification("success", "Account Updated", `User #${id} ${action} succeeded.`);
    } catch (e: any) {
      showNotification("error", "Action Failed", e.message || "Could not update user status.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/users", form);
      setShowModal(false);
      setForm({
        fullName: "",
        username: "",
        email: "",
        password: "",
        role: "USER",
        organizationId: orgs[0]?.id || 1,
      });
      const data = await api.get("/users");
      setUsers(Array.isArray(data) ? data : []);
      showNotification("success", "User Created", "The new account has been provisioned.");
    } catch (err: any) {
      showNotification("error", "Creation Failed", err.message || "Could not create user.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveApp = async (app: any) => {
    try {
      const res = await api.post(`/applications/${app.id}/approve`, {});
      const [appsRes, usersRes] = await Promise.all([
        api.get("/applications"),
        api.get("/users"),
      ]);
      setApplications(Array.isArray(appsRes) ? appsRes : []);
      setUsers(Array.isArray(usersRes) ? usersRes : []);
      setApprovedNotice({
        username: app.username,
        password: res.generatedPassword,
      });
      showNotification("success", "Application Approved", `Account created for ${app.fullName}.`);
    } catch (e: any) {
      showNotification("error", "Approval Failed", e.message || "Could not approve application.");
    }
  };

  const handleRejectApp = async (app: any) => {
    try {
      await api.post(`/applications/${app.id}/reject`, {});
      const appsRes = await api.get("/applications");
      setApplications(Array.isArray(appsRes) ? appsRes : []);
      showNotification("info", "Application Rejected", `Request from ${app.fullName} rejected.`);
    } catch (e: any) {
      showNotification("error", "Rejection Failed", e.message || "Could not reject application.");
    }
  };

  const getAvailableRoles = () => {
    if (currentUser?.role === "SUPER_ADMIN") {
      return ["SUPER_ADMIN", "ADMIN", "ISSUER", "VERIFIER", "USER"];
    }
    return ["ISSUER", "VERIFIER", "USER"];
  };

  const pendingApps = applications.filter((a) => a.status === "PENDING").length;
  const activeUsersCount = users.filter((u) => u.status === "ACTIVE").length;

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (q) {
        const hay = [u.fullName, u.username, u.email, u.role, orgMap[u.organizationId]]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter, orgMap]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter((a) =>
      [a.fullName, a.username, a.email, a.notes, a.status]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [applications, searchQuery]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const paginatedApps = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredApps.slice(start, start + pageSize);
  }, [filteredApps, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Access"
        description="Manage RBAC user accounts, organizational assignments, and portal access applications"
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add User</span>
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Users" value={users.length} loading={loading} />
        <KpiCard label="Active Accounts" value={activeUsersCount} tone="success" loading={loading} />
        <KpiCard
          label="Pending Applications"
          value={pendingApps}
          tone={pendingApps > 0 ? "warning" : "default"}
          loading={loading}
        />
        <KpiCard label="Organizations" value={orgs.length} loading={loading} />
      </div>

      <SectionCard
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, username, email..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-52"
              />
            </div>
            {activeTab === "users" && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                className="h-8 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              >
                <option value="ALL">All Roles</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="ADMIN">Admin</option>
                <option value="ISSUER">Issuer</option>
                <option value="VERIFIER">Verifier</option>
                <option value="USER">User</option>
              </select>
            )}
          </div>
        }
        title={activeTab === "users" ? "Directory Accounts" : "Access Applications"}
        subtitle={
          activeTab === "users"
            ? "Active and suspended user accounts across organizations"
            : "Review external access requests before provisioning credentials"
        }
        noPadding
      >
        {/* Tab Bar */}
        <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`pb-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "users"
                ? "border-[#3B82F6] text-slate-900 dark:text-slate-50"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Users ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("applications")}
            className={`pb-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "applications"
                ? "border-[#3B82F6] text-slate-900 dark:text-slate-50"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Access Applications ({pendingApps} pending)
          </button>
        </div>

        {activeTab === "users" ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3">User</th>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {loading ? (
                    <TableSkeleton rows={5} columns={6} />
                  ) : paginatedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          icon={<Users className="w-5 h-5" />}
                          title="No users match"
                          description="Adjust your search or role filter."
                        />
                      </td>
                    </tr>
                  ) : (
                    paginatedUsers.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {u.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {u.email}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {u.username}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {orgMap[u.organizationId] || `Org #${u.organizationId}`}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          {u.role?.replace(/_/g, " ")}
                        </td>
                        <td className="px-4 py-3">
                          <StatusIndicator status={u.status || "ACTIVE"} />
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {u.status === "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() => handleAction(u.id, "suspend")}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#D97706] dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAction(u.id, "activate")}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                            >
                              Activate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!loading && filteredUsers.length > 0 && (
              <PaginationControls
                totalItems={filteredUsers.length}
                currentPage={currentPage}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            )}
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3">Applicant</th>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {loading ? (
                    <TableSkeleton rows={4} columns={6} />
                  ) : paginatedApps.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          title="No access applications"
                          description="External registration requests will appear here for review."
                        />
                      </td>
                    </tr>
                  ) : (
                    paginatedApps.map((app) => (
                      <tr
                        key={app.id}
                        className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {app.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {app.email}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {app.username}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {orgMap[app.organizationId] || `Org #${app.organizationId}`}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                          {app.notes || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <StatusIndicator status={app.status || "PENDING"} />
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {app.status === "PENDING" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleApproveApp(app)}
                                className="px-2.5 py-1 rounded bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectApp(app)}
                                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!loading && filteredApps.length > 0 && (
              <PaginationControls
                totalItems={filteredApps.length}
                currentPage={currentPage}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            )}
          </>
        )}
      </SectionCard>

      {/* Add User Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => !submitting && setShowModal(false)}
        title="Provision User Account"
        subtitle="Create a new user with organizational and RBAC role assignments"
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Jane Doe"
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
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="janedoe"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jane@organization.com"
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Set initial password"
                className="w-full px-3 pr-9 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Organization
              </label>
              <select
                value={form.organizationId}
                onChange={(e) =>
                  setForm({ ...form, organizationId: Number(e.target.value) })
                }
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              >
                {getAvailableRoles().map((role) => (
                  <option key={role} value={role}>
                    {role.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {submitting ? "Provisioning..." : "Create User"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Approved Credentials Modal (replaces window.alert) */}
      <Modal
        isOpen={Boolean(approvedNotice)}
        onClose={() => setApprovedNotice(null)}
        title="Account Provisioned"
        subtitle="Share the temporary credentials securely with the user"
        size="sm"
      >
        {approvedNotice && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-200">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Application approved and user account created.</span>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Username</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {approvedNotice.username}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Temporary Password</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-[#3B82F6] dark:text-blue-400">
                    {approvedNotice.password}
                  </span>
                  <CopyButton text={approvedNotice.password} />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setApprovedNotice(null)}
                className="px-4 py-2 rounded-md bg-slate-900 dark:bg-[#3B82F6] text-white text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
