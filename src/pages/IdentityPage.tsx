import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { format } from "date-fns";
import {
  Fingerprint,
  ShieldCheck,
  Plus,
  CheckCircle,
  Pause,
  Play,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { BlockchainProofModal } from "../components/BlockchainProofModal";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  CopyButton,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  ConfirmDialog,
  formatHash,
} from "../components/ui/EnterpriseUI";

export function IdentityPage() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [identities, setIdentities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [showAnchorModal, setShowAnchorModal] = useState(false);
  const [proofModal, setProofModal] = useState<{ isOpen: boolean; id: number | null }>({
    isOpen: false,
    id: null,
  });
  const [confirmAction, setConfirmAction] = useState<{ id: number; action: string } | null>(null);

  const [form, setForm] = useState({ userId: "", walletAddress: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canManage = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  async function loadIdentities() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get("/identities");
      setIdentities(Array.isArray(data) ? data : []);
    } catch (err: any) {
      const msg = err.message || "Could not load identities.";
      setError(msg);
      showNotification("error", "Load Failed", msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIdentities();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const kpis = useMemo(() => {
    const verified = identities.filter((i) => i.verificationStatus === "VERIFIED").length;
    const active = identities.filter((i) => i.identityStatus === "ACTIVE").length;
    const suspendedOrRevoked = identities.filter(
      (i) => i.identityStatus === "SUSPENDED" || i.identityStatus === "REVOKED"
    ).length;
    return { total: identities.length, verified, active, suspendedOrRevoked };
  }, [identities]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return identities.filter((i) => {
      if (statusFilter !== "ALL" && i.identityStatus !== statusFilter) return false;
      if (q) {
        const hay = [String(i.id), String(i.userId), i.did, i.walletAddress, i.identityHash]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [identities, searchQuery, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/identities", form);
      setShowAnchorModal(false);
      setForm({ userId: "", walletAddress: "" });
      await loadIdentities();
      showNotification(
        "success",
        "Identity Anchored",
        "Decentralized identity created and anchored to the ledger."
      );
    } catch (err: any) {
      showNotification("error", "Anchor Failed", err.message || "Failed to anchor identity.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAction = async (id: number, action: string) => {
    if (!canManage) {
      showNotification("error", "Access Denied", "Your role cannot modify identity states.");
      return;
    }
    setActionLoading(id);
    try {
      await api.put(`/identities/${id}/${action}`);
      showNotification("success", "Identity Updated", `Identity #${id} ${action} succeeded.`);
      setConfirmAction(null);
      await loadIdentities();
    } catch (err: any) {
      showNotification("error", "Operation Failed", err.message || `Failed to ${action} identity.`);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Identity (DID)"
        description="Manage decentralized identifiers, verification status, and on-chain cryptographic anchors"
        actions={
          <>
            <button
              type="button"
              onClick={loadIdentities}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowAnchorModal(true)}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Anchor Identity</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadIdentities} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Identities" value={kpis.total} loading={loading} />
        <KpiCard label="Verified DIDs" value={kpis.verified} tone="success" loading={loading} />
        <KpiCard label="Active Identities" value={kpis.active} tone="info" loading={loading} />
        <KpiCard
          label="Suspended / Revoked"
          value={kpis.suspendedOrRevoked}
          tone={kpis.suspendedOrRevoked > 0 ? "warning" : "default"}
          loading={loading}
        />
      </div>

      <SectionCard
        title="Registered Identities"
        subtitle="Decentralized identity profiles linked to workspace accounts"
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search DID, user ID, wallet..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-52"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by identity status"
              className="h-8 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REVOKED">Revoked</option>
            </select>
          </div>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Subject</th>
                <th className="px-4 py-3">DID Identifier</th>
                <th className="px-4 py-3">Wallet Address</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Lifecycle Status</th>
                <th className="px-4 py-3">Last Updated</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={<Fingerprint className="w-5 h-5" />}
                      title="No identities found"
                      description="Anchor a decentralized identity to link a user account to an on-chain cryptographic identifier."
                      action={
                        canManage ? (
                          <button
                            type="button"
                            onClick={() => setShowAnchorModal(true)}
                            className="px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium"
                          >
                            Anchor Identity
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginated.map((i) => (
                  <tr
                    key={i.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                        User #{i.userId}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        Identity #{i.id}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono text-[11px] text-[#3B82F6] dark:text-blue-400"
                          title={i.did}
                        >
                          {formatHash(i.did, 16, 6)}
                        </span>
                        <CopyButton text={i.did} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono text-[11px] text-slate-600 dark:text-slate-300"
                          title={i.walletAddress}
                        >
                          {formatHash(i.walletAddress, 8, 6)}
                        </span>
                        {i.walletAddress && <CopyButton text={i.walletAddress} />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusIndicator status={i.verificationStatus || "PENDING"} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusIndicator status={i.identityStatus || "ACTIVE"} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {i.updatedAt ? format(new Date(i.updatedAt), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setProofModal({ isOpen: true, id: i.id })}
                          title="Inspect cryptographic proof"
                          className="p-1.5 rounded text-[#3B82F6] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>

                        {canManage && i.verificationStatus !== "VERIFIED" && (
                          <button
                            type="button"
                            onClick={() => handleAction(i.id, "verify")}
                            disabled={actionLoading === i.id}
                            title="Verify identity"
                            className="p-1.5 rounded text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-40"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canManage && i.identityStatus === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => handleAction(i.id, "suspend")}
                            disabled={actionLoading === i.id}
                            title="Suspend identity"
                            className="p-1.5 rounded text-[#D97706] dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors disabled:opacity-40"
                          >
                            <Pause className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canManage && i.identityStatus === "SUSPENDED" && (
                          <button
                            type="button"
                            onClick={() => handleAction(i.id, "reactivate")}
                            disabled={actionLoading === i.id}
                            title="Reactivate identity"
                            className="p-1.5 rounded text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-40"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canManage && i.identityStatus !== "REVOKED" && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ id: i.id, action: "revoke" })}
                            disabled={actionLoading === i.id}
                            title="Revoke identity"
                            className="p-1.5 rounded text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-40"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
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

      {/* Anchor Identity Modal */}
      <Modal
        isOpen={showAnchorModal}
        onClose={() => !isSubmitting && setShowAnchorModal(false)}
        title="Anchor Decentralized Identity"
        subtitle="Create a new DID record and anchor its cryptographic digest on-chain"
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              User ID
            </label>
            <input
              type="number"
              required
              disabled={isSubmitting}
              value={form.userId}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              placeholder="e.g. 5"
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Wallet Address (Optional)
            </label>
            <input
              type="text"
              disabled={isSubmitting}
              value={form.walletAddress}
              onChange={(e) => setForm({ ...form, walletAddress: e.target.value })}
              placeholder="0x..."
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
            />
          </div>

          <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            This operation computes a deterministic hash of the identity profile and submits an anchor transaction to AegisIDRegistry.
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowAnchorModal(false)}
              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {isSubmitting ? "Anchoring..." : "Confirm Anchor"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() =>
          confirmAction && handleAction(confirmAction.id, confirmAction.action)
        }
        title="Revoke Identity"
        description={`Are you sure you want to revoke Identity #${confirmAction?.id}? Revoked identities fail cryptographic verification checks.`}
        confirmLabel="Revoke Identity"
        destructive
        loading={actionLoading === confirmAction?.id}
      />

      {proofModal.isOpen && proofModal.id && (
        <BlockchainProofModal
          isOpen={proofModal.isOpen}
          onClose={() => setProofModal({ isOpen: false, id: null })}
          entityType="identity"
          entityId={proofModal.id}
        />
      )}
    </div>
  );
}
