import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { format } from "date-fns";
import {
  Award,
  Plus,
  ShieldCheck,
  RefreshCw,
  XCircle,
  Play,
  Search,
  Share2,
  Eye,
  Building2,
  Ban,
  AlertTriangle,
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
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";

interface CredentialsPageProps {
  onOpenPublicVerify?: (credentialId: string) => void;
}

export function CredentialsPage({ onOpenPublicVerify }: CredentialsPageProps) {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [credentials, setCredentials] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [identities, setIdentities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [viewTarget, setViewTarget] = useState<any | null>(null);
  const [shareTarget, setShareTarget] = useState<any | null>(null);
  const [issuerInfoTarget, setIssuerInfoTarget] = useState<any | null>(null);
  const [proofModal, setProofModal] = useState<{ isOpen: boolean; id: number | null }>({
    isOpen: false,
    id: null,
  });
  const [revokeTarget, setRevokeTarget] = useState<any | null>(null);

  const [form, setForm] = useState({
    identityId: "",
    issuerId: user?.id ? String(user.id) : "",
    credentialType: "DigitalPassportCredential",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canManage =
    user?.role === "SUPER_ADMIN" || user?.role === "ADMIN" || user?.role === "ISSUER";

  async function loadCredentials() {
    setLoading(true);
    setError(null);
    try {
      const [credData, orgData, idData] = await Promise.all([
        api.get("/credentials"),
        api.get("/organizations").catch(() => []),
        api.get("/identities").catch(() => []),
      ]);
      setCredentials(Array.isArray(credData) ? credData : []);
      setOrganizations(Array.isArray(orgData) ? orgData : []);
      setIdentities(Array.isArray(idData) ? idData : []);
    } catch (err: any) {
      const msg = err.message || "Could not load credentials.";
      setError(msg);
      showNotification("error", "Load Failed", msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCredentials();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Scope for normal Document Owner (USER)
  const scopedCredentials = useMemo(() => {
    if (user?.role !== "USER") return credentials;
    const myIdentityIds = new Set(
      identities
        .filter((i) => Number(i.userId) === Number(user.id))
        .map((i) => Number(i.id))
    );
    return credentials.filter((c) => myIdentityIds.has(Number(c.identityId)));
  }, [credentials, identities, user]);

  const resolveInstitution = (issuerId: number) => {
    const matched =
      organizations.find((o) => Number(o.id) === 2) ||
      organizations.find((o) => Number(o.id) === Number(issuerId)) ||
      organizations[0];
    return matched || { name: "Authorized Issuing Institution", code: "ISSUER", country: "—" };
  };

  const kpis = useMemo(() => {
    const active = scopedCredentials.filter((c) => c.status === "ACTIVE").length;
    const revoked = scopedCredentials.filter((c) => c.status === "REVOKED").length;
    const expired = scopedCredentials.filter((c) => c.status === "EXPIRED").length;
    return { total: scopedCredentials.length, active, revoked, expired };
  }, [scopedCredentials]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedCredentials.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (q) {
        const hay = [
          String(c.id),
          String(c.identityId),
          String(c.issuerId),
          c.credentialType,
          c.credentialHash,
          c.blockchainTxHash,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedCredentials, searchQuery, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) {
      showNotification("error", "Access Denied", "Your role cannot issue credentials.");
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post("/credentials", form);
      setShowModal(false);
      setForm({
        identityId: "",
        issuerId: user?.id ? String(user.id) : "",
        credentialType: "DigitalPassportCredential",
      });
      await loadCredentials();
      showNotification(
        "success",
        "Credential Issued",
        "Verifiable credential issued and anchored to the ledger."
      );
    } catch (err: any) {
      showNotification("error", "Issuance Failed", err.message || "Failed to issue credential.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAction = async (id: number, action: string) => {
    if (!canManage) {
      showNotification("error", "Access Denied", "Your role cannot modify credentials.");
      return;
    }
    setActionLoading(id);
    try {
      await api.put(`/credentials/${id}/${action}`);
      showNotification(
        "success",
        "Credential Updated",
        `Credential #${id} ${action} succeeded.`
      );
      setRevokeTarget(null);
      await loadCredentials();
    } catch (err: any) {
      showNotification(
        "error",
        "Operation Failed",
        err.message || `Failed to ${action} credential.`
      );
    } finally {
      setActionLoading(null);
    }
  };

  const shareUrl = shareTarget
    ? `${window.location.origin}/verify?id=${encodeURIComponent(String(shareTarget.id))}`
    : "";

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={user?.role === "USER" ? "My Digital Credentials" : "Digital Credential Management"}
        description="View, share, verify, issue, and revoke tamper-evident digital credentials with cryptographic proofs"
        actions={
          <>
            <button
              type="button"
              onClick={loadCredentials}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Issue Credential</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadCredentials} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Credentials" value={kpis.total} loading={loading} />
        <KpiCard
          label="Active & Valid"
          value={kpis.active}
          supportingText="Eligible for verification"
          tone="success"
          loading={loading}
        />
        <KpiCard
          label="Revoked (Invalid)"
          value={kpis.revoked}
          supportingText="Revocation distinct from doc deletion"
          tone={kpis.revoked > 0 ? "error" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Expired"
          value={kpis.expired}
          tone={kpis.expired > 0 ? "warning" : "default"}
          loading={loading}
        />
      </div>

      <SectionCard
        title="Issued Digital Credentials"
        subtitle="Credentials result from issuer verification and remain distinct from raw uploaded documents"
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search type, ID, or hash..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-52"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by credential status"
              className="h-8 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="REVOKED">Revoked</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Credential ID</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Issuing Institution</th>
                <th className="px-4 py-3">Issued / Expires</th>
                <th className="px-4 py-3">Blockchain Anchor</th>
                <th className="px-4 py-3">Status</th>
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
                      icon={<Award className="w-5 h-5" />}
                      title="No digital credentials found"
                      description={
                        user?.role === "USER"
                          ? "Once an authorized issuer verifies your submitted documents, issued digital credentials will appear here."
                          : "Issue a verifiable credential after reviewing and approving an applicant's identity or documents."
                      }
                      action={
                        canManage ? (
                          <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium"
                          >
                            Issue Credential
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginated.map((c) => {
                  const inst = resolveInstitution(c.issuerId);
                  const isRevoked = c.status === "REVOKED";
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          CRED-{c.id}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Identity #{c.identityId}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {formatCategoryLabel(c.credentialType)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setIssuerInfoTarget({ credential: c, institution: inst })}
                          className="text-left hover:underline text-slate-800 dark:text-slate-200 font-medium"
                        >
                          {inst.name}
                        </button>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                          Issuer #{c.issuerId}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        <div>{c.issuedAt ? format(new Date(c.issuedAt), "MMM d, yyyy") : "—"}</div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          Exp: {c.expiresAt ? format(new Date(c.expiresAt), "MMM d, yyyy") : "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] text-[#3B82F6] dark:text-blue-400">
                            {formatHash(c.blockchainTxHash, 8, 6)}
                          </span>
                          {c.blockchainTxHash && <CopyButton text={c.blockchainTxHash} />}
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                          {c.blockchainTxHash ? "Anchored on EVM" : "Not Anchored"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusIndicator
                          status={c.status || "ACTIVE"}
                          label={isRevoked ? "Revoked (Invalid)" : undefined}
                        />
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewTarget(c)}
                            title="View Credential"
                            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setShareTarget(c)}
                            title="Share Credential"
                            className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setProofModal({ isOpen: true, id: c.id })}
                            className="px-2 py-1 rounded text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 inline-flex items-center gap-1 transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verify</span>
                          </button>

                          {canManage && c.status === "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => setRevokeTarget(c)}
                              disabled={actionLoading === c.id}
                              title="Revoke credential"
                              className="p-1.5 rounded text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-40"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {canManage && c.status === "REVOKED" && (
                            <button
                              type="button"
                              onClick={() => handleAction(c.id, "reactivate")}
                              disabled={actionLoading === c.id}
                              title="Reactivate credential"
                              className="p-1.5 rounded text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-40"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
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

      {/* View Credential Modal */}
      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `Digital Credential CRED-${viewTarget.id}` : ""}
        subtitle={viewTarget ? formatCategoryLabel(viewTarget.credentialType) : ""}
        size="md"
      >
        {viewTarget && (
          <div className="space-y-4">
            {viewTarget.status === "REVOKED" && (
              <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex items-start gap-2 text-xs text-[#DC2626] dark:text-red-400">
                <Ban className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This credential has been revoked by its issuer and is NOT valid. Revocation
                  invalidates the attestation while preserving the immutable audit trail.
                </span>
              </div>
            )}

            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
              <div className="px-4 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd>
                  <StatusIndicator
                    status={viewTarget.status}
                    label={viewTarget.status === "REVOKED" ? "Revoked (Invalid)" : undefined}
                  />
                </dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Issuing Institution</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {resolveInstitution(viewTarget.issuerId).name}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Bound Identity</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  Identity #{viewTarget.identityId}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Issued Date</dt>
                <dd className="tabular-nums text-slate-900 dark:text-slate-100">
                  {viewTarget.issuedAt ? format(new Date(viewTarget.issuedAt), "MMM d, yyyy HH:mm") : "—"}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Expiry Date</dt>
                <dd className="tabular-nums text-slate-900 dark:text-slate-100">
                  {viewTarget.expiresAt ? format(new Date(viewTarget.expiresAt), "MMM d, yyyy") : "—"}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between items-center gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Credential Hash</dt>
                <dd className="flex items-center gap-1.5 font-mono text-[#3B82F6] dark:text-blue-400">
                  <span>{formatHash(viewTarget.credentialHash, 8, 6)}</span>
                  <CopyButton text={viewTarget.credentialHash} />
                </dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between items-center gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Blockchain Anchor</dt>
                <dd className="flex items-center gap-1.5 font-mono text-slate-700 dark:text-slate-300">
                  <span>{formatHash(viewTarget.blockchainTxHash, 8, 6)}</span>
                  {viewTarget.blockchainTxHash && <CopyButton text={viewTarget.blockchainTxHash} />}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2">
              {onOpenPublicVerify && (
                <button
                  type="button"
                  onClick={() => {
                    const id = String(viewTarget.id);
                    setViewTarget(null);
                    onOpenPublicVerify(id);
                  }}
                  className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Open Public Verifier
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Share Credential Modal */}
      <Modal
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        title="Share Credential Verification Link"
        subtitle="External verifiers receive only authorized public status metadata—never private documents"
        size="md"
      >
        {shareTarget && (
          <div className="space-y-4">
            {shareTarget.status === "REVOKED" && (
              <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This credential is currently REVOKED. Any external verifier using this link will be
                  explicitly notified that the credential is invalid.
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Public Verification URL
              </label>
              <div className="flex items-center gap-2 p-2.5 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700">
                <span className="flex-1 font-mono text-xs text-slate-700 dark:text-slate-300 truncate">
                  {shareUrl}
                </span>
                <CopyButton text={shareUrl} label="Copy link" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Credential Verification Hash
              </label>
              <div className="flex items-center gap-2 p-2.5 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700">
                <span className="flex-1 font-mono text-xs text-slate-700 dark:text-slate-300 truncate">
                  {shareTarget.credentialHash}
                </span>
                <CopyButton text={shareTarget.credentialHash} label="Copy hash" />
              </div>
            </div>

            <div className="p-3 rounded-md bg-slate-50 dark:bg-[#182235]/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              Disclosed publicly: validity status, issuing institution, credential type, issue/expiry
              dates, revocation state, and blockchain anchor proof. Private files remain protected.
            </div>
          </div>
        )}
      </Modal>

      {/* Issuer Info Modal */}
      <Modal
        isOpen={Boolean(issuerInfoTarget)}
        onClose={() => setIssuerInfoTarget(null)}
        title="Issuing Institution Details"
        subtitle="Authorized institution metadata for this digital credential"
        size="sm"
      >
        {issuerInfoTarget && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="w-10 h-10 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#3B82F6]">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {issuerInfoTarget.institution.name}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Code: {issuerInfoTarget.institution.code} ·{" "}
                  {issuerInfoTarget.institution.country || "Global"}
                </p>
              </div>
            </div>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Issuer Officer ID</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  #{issuerInfoTarget.credential.issuerId}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Authorization Status</dt>
                <dd>
                  <StatusIndicator status={issuerInfoTarget.institution.status || "ACTIVE"} />
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      {/* Issue Credential Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => !isSubmitting && setShowModal(false)}
        title="Issue Verifiable Credential"
        subtitle="Create a signed credential record and anchor its hash on-chain"
        size="md"
      >
        <form onSubmit={handleIssue} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Identity ID
              </label>
              <input
                type="number"
                required
                disabled={isSubmitting}
                value={form.identityId}
                onChange={(e) => setForm({ ...form, identityId: e.target.value })}
                placeholder="e.g. 1"
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Issuer User ID
              </label>
              <input
                type="number"
                required
                disabled={isSubmitting}
                value={form.issuerId}
                onChange={(e) => setForm({ ...form, issuerId: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Credential Type
            </label>
            <input
              type="text"
              required
              disabled={isSubmitting}
              value={form.credentialType}
              onChange={(e) => setForm({ ...form, credentialType: e.target.value })}
              placeholder="e.g. DigitalPassportCredential"
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
            />
          </div>

          <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            Issuing a credential computes its cryptographic digest and anchors it on the EVM ledger
            with a 1-year default validity window.
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowModal(false)}
              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {isSubmitting ? "Issuing..." : "Issue & Anchor"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => revokeTarget && handleAction(revokeTarget.id, "revoke")}
        title="Revoke Digital Credential"
        description={`Are you sure you want to revoke CRED-${revokeTarget?.id} (${formatCategoryLabel(revokeTarget?.credentialType)})? Revocation invalidates the credential across all public and internal verification checks without deleting underlying submitted documents.`}
        confirmLabel="Revoke Credential"
        destructive
        loading={actionLoading === revokeTarget?.id}
      />

      {proofModal.isOpen && proofModal.id && (
        <BlockchainProofModal
          isOpen={proofModal.isOpen}
          onClose={() => setProofModal({ isOpen: false, id: null })}
          entityType="credential"
          entityId={proofModal.id}
        />
      )}
    </div>
  );
}
