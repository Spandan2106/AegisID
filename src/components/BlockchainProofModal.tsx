import React, { useEffect, useState } from "react";
import { ShieldCheck, FileCheck, AlertCircle } from "lucide-react";
import { api } from "../api/client";
import { Modal, CopyButton, StatusIndicator, formatHash } from "./ui/EnterpriseUI";

interface BlockchainProofModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: "identity" | "credential" | "asset";
  entityId: string | number;
}

export function BlockchainProofModal({
  isOpen,
  onClose,
  entityType,
  entityId,
}: BlockchainProofModalProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [chainStatus, setChainStatus] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setError(null);
    setData(null);

    Promise.all([
      api.get(`/verification/${entityType}/${entityId}`),
      api.get("/blockchain/status").catch(() => null),
    ])
      .then(([verifyRes, statusRes]) => {
        if (!active) return;
        setData(verifyRes);
        setChainStatus(statusRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to retrieve blockchain proof.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, entityType, entityId]);

  const contractAddress = chainStatus?.contractAddress || "—";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cryptographic Proof & Ledger Anchor"
      subtitle={`Verification record for ${entityType} #${entityId}`}
      size="lg"
    >
      {loading ? (
        <div className="py-10 flex flex-col items-center justify-center gap-3">
          <div className="w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-[#3B82F6] animate-spin" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verifying cryptographic anchor...
          </p>
        </div>
      ) : error ? (
        <div className="py-8 flex flex-col items-center text-center gap-2">
          <AlertCircle className="w-7 h-7 text-[#DC2626] dark:text-red-400" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Verification Error
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            {error}
          </p>
        </div>
      ) : data ? (
        <div className="space-y-5">
          {/* Summary Banner */}
          <div
            className={`p-4 rounded-lg border flex items-start gap-3 ${
              data.valid
                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60"
                : "bg-red-50/70 dark:bg-red-950/20 border-red-200 dark:border-red-900/60"
            }`}
          >
            <FileCheck
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                data.valid
                  ? "text-[#16A34A] dark:text-emerald-400"
                  : "text-[#DC2626] dark:text-red-400"
              }`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {data.valid ? "Cryptographic Verification Passed" : "Verification Attention Required"}
                </h4>
                <StatusIndicator status={data.status || (data.valid ? "VERIFIED" : "INVALID")} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {data.message}
              </p>
            </div>
          </div>

          {/* Proof Metadata Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">Entity</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 capitalize">
                {entityType} #{entityId}
              </span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">Hash Integrity</span>
              <StatusIndicator status={data.hashMatched ? "VERIFIED" : "FAILED"} label={data.hashMatched ? "Matched" : "Mismatch"} />
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">On-Chain Anchor</span>
              <StatusIndicator status={data.blockchainVerified ? "CONFIRMED" : "PENDING"} />
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">Transaction Hash</span>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-mono text-slate-900 dark:text-slate-100 truncate" title={data.transactionHash}>
                  {formatHash(data.transactionHash, 10, 8)}
                </span>
                {data.transactionHash && <CopyButton text={data.transactionHash} />}
              </div>
            </div>
            {chainStatus && (
              <>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Network</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {chainStatus.network} (Chain ID {chainStatus.chainId})
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Registry Contract</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-slate-700 dark:text-slate-300" title={contractAddress}>
                      {formatHash(contractAddress, 10, 8)}
                    </span>
                    {chainStatus.contractAddress && <CopyButton text={chainStatus.contractAddress} />}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md text-xs font-medium bg-slate-900 dark:bg-[#3B82F6] text-white hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-slate-500">
          <ShieldCheck className="w-6 h-6 mx-auto mb-2 text-slate-400" />
          No proof data returned.
        </div>
      )}
    </Modal>
  );
}
