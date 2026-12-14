import React, { useEffect, useState, useMemo } from "react";
import { api } from "../api/client";
import { RefreshCw, ShieldAlert, Search, Blocks } from "lucide-react";
import { format } from "date-fns";
import { TamperSimulationModal } from "../components/TamperSimulationModal";
import { NetworkVisualizer } from "../components/NetworkVisualizer";
import { NetworkNodeGraph } from "../components/NetworkNodeGraph";
import {
  PageHeader,
  SectionCard,
  KpiCard,
  StatusIndicator,
  CopyButton,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  ErrorState,
  formatHash,
} from "../components/ui/EnterpriseUI";

export function BlockchainPage() {
  const [status, setStatus] = useState<any>(null);
  const [txs, setTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSimulationOpen, setIsSimulationOpen] = useState(false);

  const [filterType, setFilterType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const [s, t] = await Promise.all([
        api.get("/blockchain/status"),
        api.get("/blockchain/transactions"),
      ]);
      setStatus(s);
      setTxs(Array.isArray(t) ? t : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load blockchain ledger data.");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const idCount = txs.filter((t) => t.entityType?.toUpperCase() === "IDENTITY").length;
    const credCount = txs.filter((t) => t.entityType?.toUpperCase() === "CREDENTIAL").length;
    const assetCount = txs.filter((t) => {
      const e = t.entityType?.toUpperCase();
      return e === "ASSET" || e === "DIGITALASSET";
    }).length;
    return { idCount, credCount, assetCount };
  }, [txs]);

  const filteredTxs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return txs.filter((t) => {
      const entityUpper = (t.entityType || "").toUpperCase();
      const matchesType =
        filterType === "ALL" ||
        entityUpper === filterType ||
        (filterType === "ASSET" && entityUpper === "DIGITALASSET");

      if (!matchesType) return false;
      if (!q) return true;

      return (
        String(t.blockchainOperation || "").toLowerCase().includes(q) ||
        String(t.entityType || "").toLowerCase().includes(q) ||
        String(t.entityId || "").toLowerCase().includes(q) ||
        String(t.transactionHash || "").toLowerCase().includes(q) ||
        String(t.blockNumber || "").toLowerCase().includes(q)
      );
    });
  }, [txs, filterType, searchQuery]);

  const paginatedTxs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTxs.slice(start, start + pageSize);
  }, [filteredTxs, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, searchQuery]);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Security & Blockchain Ledger"
        description="EVM smart contract anchor status, entity topology, and immutable transaction records"
        actions={
          <>
            <button
              type="button"
              onClick={load}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSimulationOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[#DC2626] hover:bg-red-700 text-white transition-colors"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Run Tamper Simulation</span>
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {/* Network KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Network"
          value={status?.network || "—"}
          supportingText={status?.status ? `Status: ${status.status}` : "Awaiting RPC status"}
          tone={status?.status ? "success" : "default"}
          loading={loading}
        />
        <KpiCard
          label="Chain ID"
          value={status?.chainId ?? "—"}
          supportingText={
            status?.contractAddress
              ? `Contract ${formatHash(status.contractAddress, 6, 4)}`
              : "EVM smart contract network"
          }
          loading={loading}
        />
        <KpiCard
          label="Latest Block"
          value={status?.blockNumber != null ? `#${status.blockNumber}` : "—"}
          supportingText="Current synchronized block height"
          tone="info"
          loading={loading}
        />
        <KpiCard
          label="Anchored Transactions"
          value={txs.length}
          supportingText={`${counts.idCount} Identities · ${counts.credCount} Credentials · ${counts.assetCount} Documents`}
          loading={loading}
        />
      </div>

      {/* Hybrid Architecture & Latest Anchors */}
      <NetworkVisualizer txs={txs} />

      {/* Entity Relationship Topology */}
      <NetworkNodeGraph txs={txs} />

      {/* Immutable Anchor Ledger Table */}
      <SectionCard
        title="Anchor Transaction Ledger"
        subtitle="Complete history of on-chain cryptographic anchoring operations"
        noPadding
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tx hash, operation, ID..."
                className="pl-8 pr-3 py-1.5 w-56 bg-slate-50 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 text-xs">
              {[
                { key: "ALL", label: "All" },
                { key: "IDENTITY", label: "Identities" },
                { key: "CREDENTIAL", label: "Credentials" },
                { key: "ASSET", label: "Documents" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    filterType === tab.key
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
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220]/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Operation</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Transaction Hash</th>
                <th className="px-4 py-3">Block</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {loading ? (
                <TableSkeleton rows={5} columns={6} />
              ) : paginatedTxs.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={<Blocks className="w-5 h-5" />}
                      title="No matching anchor records"
                      description={
                        searchQuery || filterType !== "ALL"
                          ? "Try adjusting your search query or entity category filter."
                          : "No transactions have been anchored to the smart contract yet."
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedTxs.map((t) => {
                  const formattedTime = t.timestamp || t.createdAt;
                  return (
                    <tr
                      key={t.id || t.transactionHash}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#182235]/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {t.blockchainOperation || "ANCHOR"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        <span className="font-medium">{t.entityType}</span>{" "}
                        <span className="text-slate-500 dark:text-slate-400">#{t.entityId}</span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs text-[#3B82F6] dark:text-blue-400">
                            {formatHash(t.transactionHash, 10, 8)}
                          </span>
                          {t.transactionHash && <CopyButton text={t.transactionHash} />}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        #{t.blockNumber ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formattedTime
                          ? format(new Date(formattedTime), "MMM d, yyyy HH:mm")
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <StatusIndicator status={t.status || "CONFIRMED"} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredTxs.length > 0 && (
          <PaginationControls
            totalItems={filteredTxs.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </SectionCard>

      <TamperSimulationModal
        isOpen={isSimulationOpen}
        onClose={() => setIsSimulationOpen(false)}
        latestTx={txs.length > 0 ? txs[0] : null}
      />
    </div>
  );
}
