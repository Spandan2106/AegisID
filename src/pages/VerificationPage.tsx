import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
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
  Legend,
} from "recharts";
import {
  CheckCircle2,
  ShieldAlert,
  Search,
  RefreshCw,
} from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  CopyButton,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  formatHash,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";

export function VerificationPage() {
  const { isDark } = useTheme();
  const [type, setType] = useState("identity");
  const [recordId, setRecordId] = useState("");
  const [result, setResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");

  // Real verification analytics data
  const [identities, setIdentities] = useState<any[]>([]);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // History table controls
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [searchTx, setSearchTx] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const [ids, creds, assetList, txs] = await Promise.all([
        api.get("/identities"),
        api.get("/credentials"),
        api.get("/assets"),
        api.get("/blockchain/transactions"),
      ]);
      setIdentities(Array.isArray(ids) ? ids : []);
      setCredentials(Array.isArray(creds) ? creds : []);
      setAssets(Array.isArray(assetList) ? assetList : []);
      setTransactions(Array.isArray(txs) ? txs : []);
    } catch (err) {
      console.error("Failed to load verification analytics", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [entityFilter, searchTx]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordId.trim()) return;
    setVerifying(true);
    setVerifyError("");
    setResult(null);
    try {
      const data = await api.get(`/verification/${type}/${encodeURIComponent(recordId.trim())}`);
      setResult(data);
    } catch (err: any) {
      setVerifyError(err.message || "Record could not be verified.");
    } finally {
      setVerifying(false);
    }
  };

  const summary = useMemo(() => {
    const idVerified = identities.filter((i) => i.verificationStatus === "VERIFIED").length;
    const idPending = identities.filter(
      (i) => i.verificationStatus !== "VERIFIED" && i.verificationStatus !== "REJECTED"
    ).length;
    const idFailed = identities.filter(
      (i) => i.verificationStatus === "REJECTED" || i.identityStatus === "REVOKED"
    ).length;

    const credActive = credentials.filter((c) => c.status === "ACTIVE").length;
    const credPending = credentials.filter((c) => c.status === "PENDING").length;
    const credRevoked = credentials.filter(
      (c) => c.status === "REVOKED" || c.status === "EXPIRED"
    ).length;

    const assetActive = assets.filter(
      (a) => a.status === "ACTIVE" || a.status === "REGISTERED"
    ).length;
    const assetSuspended = assets.filter((a) => a.status === "SUSPENDED").length;
    const assetFailed = assets.filter((a) => a.status === "REVOKED" || a.status === "FAILED").length;

    return {
      completed: idVerified + credActive + assetActive,
      pending: idPending + credPending + assetSuspended,
      failed: idFailed + credRevoked + assetFailed,
      anchored: transactions.filter((t) => t.status === "SUCCESS").length,
      chart: [
        { entity: "Identities", Verified: idVerified, Pending: idPending, Failed: idFailed },
        { entity: "Credentials", Verified: credActive, Pending: credPending, Failed: credRevoked },
        { entity: "Documents", Verified: assetActive, Pending: assetSuspended, Failed: assetFailed },
      ],
    };
  }, [identities, credentials, assets, transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchTx.trim().toLowerCase();
    return transactions.filter((t) => {
      if (entityFilter !== "ALL" && (t.entityType || "").toUpperCase() !== entityFilter) {
        return false;
      }
      if (q) {
        const hay = [t.transactionHash, t.blockchainOperation, t.entityType, String(t.entityId)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, entityFilter, searchTx]);

  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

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
    <div className="space-y-6">
      <PageHeader
        title="Verification"
        description="Cryptographically validate identities, verifiable credentials, and documents against the registry and ledger"
        actions={
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Completed Verifications"
          value={summary.completed}
          supportingText="Active verified records"
          tone="success"
          loading={loading}
        />
        <KpiCard
          label="Pending / Suspended"
          value={summary.pending}
          supportingText="Awaiting review or reactivation"
          tone={summary.pending > 0 ? "warning" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Revoked / Failed"
          value={summary.failed}
          supportingText="Revoked, expired, or rejected"
          tone={summary.failed > 0 ? "error" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Ledger Anchors"
          value={summary.anchored}
          supportingText="Confirmed blockchain transactions"
          tone="info"
          loading={loading}
        />
      </div>

      {/* Portal + Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Unified Cryptographic Verification Portal */}
        <SectionCard
          title="Cryptographic Lookup"
          subtitle="Verify a record ID, DID, or SHA-256 hash directly against database and smart contract state"
          className="lg:col-span-3"
        >
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Entity Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full h-9 px-3 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                >
                  <option value="identity">Identity (DID / ID)</option>
                  <option value="credential">Verifiable Credential</option>
                  <option value="asset">Digital Document</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Record ID, DID, or Hash
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={recordId}
                    onChange={(e) => setRecordId(e.target.value)}
                    placeholder="e.g. 1, did:aegis:..., or 0xa1b2c3..."
                    className="flex-1 h-9 px-3 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="h-9 px-4 bg-[#3B82F6] hover:bg-blue-600 text-white rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{verifying ? "Verifying..." : "Verify"}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>

          {verifyError && (
            <div className="mt-4 p-3.5 rounded-md bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400 flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{verifyError}</span>
            </div>
          )}

          {result && (
            <div className="mt-5 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div
                className={`px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 ${
                  result.valid
                    ? "bg-emerald-50/60 dark:bg-emerald-950/20"
                    : "bg-red-50/60 dark:bg-red-950/20"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      result.valid
                        ? "text-[#16A34A] dark:text-emerald-400"
                        : "text-[#DC2626] dark:text-red-400"
                    }`}
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                    {result.valid ? "Authentic & Cryptographically Valid" : "Verification Failed"}
                  </span>
                </div>
                <StatusIndicator status={result.status || (result.valid ? "VERIFIED" : "INVALID")} />
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs bg-white dark:bg-[#0B1220]">
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">On-Chain Anchor</span>
                  <StatusIndicator
                    status={result.blockchainVerified ? "VERIFIED" : "FAILED"}
                    label={result.blockchainVerified ? "Anchored & Confirmed" : "Not Found"}
                  />
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Hash Integrity</span>
                  <StatusIndicator
                    status={result.hashMatched ? "VERIFIED" : "FAILED"}
                    label={result.hashMatched ? "Matched" : "Mismatch"}
                  />
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Transaction Hash</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="font-mono text-[#3B82F6] dark:text-blue-400 truncate"
                      title={result.transactionHash}
                    >
                      {formatHash(result.transactionHash, 10, 8)}
                    </span>
                    {result.transactionHash && <CopyButton text={result.transactionHash} />}
                  </div>
                </div>
                <div className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {result.message}
                </div>
              </div>
            </div>
          )}
        </SectionCard>

        {/* Verification Status by Entity Chart */}
        <SectionCard
          title="Verification Breakdown by Registry"
          subtitle="Verified, pending, and revoked counts per entity category"
          className="lg:col-span-2"
        >
          {loading ? (
            <div className="h-56 bg-slate-100 dark:bg-slate-800/50 rounded animate-pulse" />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.chart}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="entity"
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
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Verified" stackId="a" fill="#16A34A" barSize={28} />
                  <Bar dataKey="Pending" stackId="a" fill="#D97706" barSize={28} />
                  <Bar dataKey="Failed" stackId="a" fill="#DC2626" radius={[3, 3, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Verification & Anchoring History Table */}
      <SectionCard
        title="Anchored Verification History"
        subtitle="On-chain cryptographic anchors recorded for identities, credentials, and documents"
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTx}
                onChange={(e) => setSearchTx(e.target.value)}
                placeholder="Search hash or operation..."
                className="h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] w-48"
              />
            </div>
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              aria-label="Filter by entity type"
              className="h-8 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ALL">All Entities</option>
              <option value="IDENTITY">Identities</option>
              <option value="CREDENTIAL">Credentials</option>
              <option value="ASSET">Documents</option>
            </select>
          </div>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Operation</th>
                <th className="px-4 py-3">Entity Reference</th>
                <th className="px-4 py-3">Transaction Hash</th>
                <th className="px-4 py-3">Block</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={5} columns={6} />
              ) : paginatedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="No verification history found"
                      description="Anchored cryptographic transactions will appear here once recorded."
                    />
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCategoryLabel(tx.blockchainOperation)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatCategoryLabel(tx.entityType)} #{tx.entityId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono text-[11px] text-[#3B82F6] dark:text-blue-400"
                          title={tx.transactionHash}
                        >
                          {formatHash(tx.transactionHash, 10, 6)}
                        </span>
                        <CopyButton text={tx.transactionHash} />
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                      #{tx.blockNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {tx.timestamp ? format(new Date(tx.timestamp), "MMM d, yyyy HH:mm") : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <StatusIndicator status={tx.status || "SUCCESS"} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredTransactions.length > 0 && (
          <PaginationControls
            totalItems={filteredTransactions.length}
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
