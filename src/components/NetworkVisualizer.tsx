import React from "react";
import { Database, Cpu, Layers, ArrowRight, ShieldCheck } from "lucide-react";
import { SectionCard, CopyButton, StatusIndicator, formatHash } from "./ui/EnterpriseUI";

interface NetworkVisualizerProps {
  txs: any[];
}

export function NetworkVisualizer({ txs }: NetworkVisualizerProps) {
  const recentTxs = Array.isArray(txs) ? txs.slice(0, 6) : [];

  const stages = [
    {
      icon: Database,
      title: "Off-Chain Repository",
      subtitle: "PII, Metadata & Documents",
      description:
        "Sensitive identity fields and document payloads remain stored off-chain under role-based access control.",
      accent: "text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#182235] border-slate-200 dark:border-slate-700",
    },
    {
      icon: Cpu,
      title: "SHA-256 Digest Engine",
      subtitle: "Deterministic Hashing",
      description:
        "Payloads are hashed into fixed-length cryptographic digests with zero personal data exposed to the ledger.",
      accent: "text-[#3B82F6] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/60",
    },
    {
      icon: Layers,
      title: "EVM Smart Contract",
      subtitle: "Immutable Anchor Proof",
      description:
        "Digests are anchored on-chain so any subsequent alteration is immediately detectable during verification.",
      accent: "text-[#16A34A] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60",
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <SectionCard
        title="Hybrid Anchoring Architecture"
        subtitle="How AegisID separates off-chain storage from on-chain cryptographic proofs"
        className="xl:col-span-7"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {stages.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <div key={stage.title} className="relative flex flex-col">
                <div className="flex-1 p-4 rounded-lg bg-slate-50/80 dark:bg-[#182235]/60 border border-slate-200 dark:border-slate-800 flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-9 h-9 rounded-md border flex items-center justify-center ${stage.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-mono font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {stage.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    {stage.subtitle}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed">
                    {stage.description}
                  </p>
                </div>
                {idx < stages.length - 1 && (
                  <div className="hidden md:flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-400">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Latest Anchored Proofs"
        subtitle="Most recent transactions recorded on the smart contract ledger"
        className="xl:col-span-5"
        noPadding
      >
        {recentTxs.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <ShieldCheck className="w-6 h-6 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              No anchored transactions recorded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Transactions appear here as identities, credentials, or documents are anchored.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {recentTxs.map((tx) => (
              <li
                key={tx.id || tx.transactionHash}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#182235]/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {tx.blockchainOperation || "ANCHOR"}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {tx.entityType} #{tx.entityId}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {formatHash(tx.transactionHash, 10, 6)}
                    </span>
                    {tx.transactionHash && <CopyButton text={tx.transactionHash} />}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <StatusIndicator status={tx.status || "CONFIRMED"} />
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    Block #{tx.blockNumber ?? "—"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
