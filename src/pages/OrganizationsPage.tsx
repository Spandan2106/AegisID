import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { Building2, Plus, Search, RefreshCw } from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  EmptyState,
  ErrorState,
  Modal,
  TableSkeleton,
} from "../components/ui/EnterpriseUI";

export function OrganizationsPage() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [orgs, setOrgs] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", country: "" });

  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [orgData, deptData] = await Promise.all([
        api.get("/organizations"),
        api.get("/departments").catch(() => []),
      ]);
      setOrgs(Array.isArray(orgData) ? orgData : []);
      setDepartments(Array.isArray(deptData) ? deptData : []);
    } catch (e: any) {
      setError(e.message || "Unable to load organizations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const deptByOrg = useMemo(() => {
    const map: Record<number, any[]> = {};
    departments.forEach((d) => {
      if (!map[d.organizationId]) map[d.organizationId] = [];
      map[d.organizationId].push(d);
    });
    return map;
  }, [departments]);

  const filteredOrgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orgs;
    return orgs.filter((o) =>
      [o.name, o.code, o.country].filter(Boolean).join(" ").toLowerCase().includes(q)
    );
  }, [orgs, searchQuery]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/organizations", {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        country: form.country.trim(),
      });
      setShowCreateModal(false);
      setForm({ name: "", code: "", country: "" });
      await loadData();
      showNotification("success", "Organization Created", `${form.name} has been added.`);
    } catch (e: any) {
      showNotification("error", "Creation Failed", e.message || "Unable to create organization.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizations"
        description="Registered organizations, jurisdictions, and organizational departments"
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
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Organization</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadData} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Organizations" value={orgs.length} loading={loading} />
        <KpiCard label="Departments" value={departments.length} loading={loading} />
        <KpiCard
          label="Jurisdictions"
          value={new Set(orgs.map((o) => o.country).filter(Boolean)).size}
          loading={loading}
        />
      </div>

      <SectionCard
        title="Organization Directory"
        subtitle="Active organizational tenants and associated business units"
        headerActions={
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, code, country..."
              className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-56"
            />
          </div>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Organization</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Departments</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={4} columns={5} />
              ) : filteredOrgs.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      icon={<Building2 className="w-5 h-5" />}
                      title="No organizations found"
                      description="No organizations match your search criteria."
                    />
                  </td>
                </tr>
              ) : (
                filteredOrgs.map((o) => {
                  const orgDepts = deptByOrg[o.id] || [];
                  return (
                    <tr
                      key={o.id}
                      className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                        {o.name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {o.code}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                        {o.country || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                        {orgDepts.length > 0
                          ? orgDepts.map((d) => d.name).join(" · ")
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusIndicator status={o.status || "ACTIVE"} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal
        isOpen={showCreateModal}
        onClose={() => !submitting && setShowCreateModal(false)}
        title="Add Organization"
        subtitle="Register a new enterprise tenant in the directory"
        size="sm"
      >
        <form onSubmit={handleCreateOrg} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Acme Security Corp"
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Code
              </label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="ACME"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Country
              </label>
              <input
                type="text"
                required
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="Germany"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
