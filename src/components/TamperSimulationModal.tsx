import React, { useState, useEffect, useMemo } from "react";
import { ShieldAlert, Database, Activity, CheckCircle2, AlertTriangle } from "lucide-react";
import { Modal } from "./ui/EnterpriseUI";

export function TamperSimulationModal({
  isOpen,
  onClose,
  latestTx,
}: {
  isOpen: boolean;
  onClose: () => void;
  latestTx: any;
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    const t1 = setTimeout(() => setStep(1), 600);
    const t2 = setTimeout(() => setStep(2), 1600);
    const t3 = setTimeout(() => setStep(3), 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isOpen]);

  const txHash =
    latestTx?.transactionHash ||
    "0x9876543210abcdef9876543210abcdef9876543210abcdef9876543210abcdef";

  const tamperedHash = useMemo(() => {
    if (!isOpen) return "";
    // Deterministic perturbation of latestTx hash for educational integrity demonstration
    const suffix = txHash.slice(-8).split("").reverse().join("");
    return txHash.slice(0, -8) + suffix;
  }, [isOpen, txHash]);

  const stages = [
    {
      num: 1,
      icon: Database,
      title: "Simulated Off-Chain Record Alteration",
      desc: "Simulates an unauthorized mutation to a local database record without updating the smart contract.",
    },
    {
      num: 2,
      icon: Activity,
      title: "Cryptographic Hash Comparison",
      desc: "Recomputes the SHA-256 digest and compares it against the anchored hash in AegisIDRegistry.",
    },
    {
      num: 3,
      icon: ShieldAlert,
      title: "Mismatch Detected",
      desc: "Digest comparison fails, preventing tampered records from passing verification.",
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Integrity Tamper Detection Simulation"
      subtitle="Interactive demonstration of hash verification against the on-chain anchor"
      size="lg"
    >
      <div className="space-y-4">
        <div className="space-y-2.5">
          {stages.map((stage) => {
            const Icon = stage.icon;
            const reached = step >= stage.num;
            const isFinalFail = stage.num === 3 && reached;
            return (
              <div
                key={stage.num}
                className={`p-3.5 rounded-lg border flex items-start gap-3 transition-colors ${
                  isFinalFail
                    ? "bg-red-50/70 dark:bg-red-950/20 border-red-200 dark:border-red-900/60"
                    : reached
                    ? "bg-slate-50 dark:bg-[#182235] border-slate-200 dark:border-slate-700"
                    : "bg-white dark:bg-[#0B1220] border-slate-200 dark:border-slate-800 opacity-50"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isFinalFail
                      ? "text-[#DC2626] dark:text-red-400"
                      : reached
                      ? "text-[#3B82F6] dark:text-blue-400"
                      : "text-slate-400"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {stage.num}. {stage.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {stage.desc}
                  </p>
                </div>
                {reached && stage.num < 3 && step > stage.num && (
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] dark:text-emerald-400 shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {step >= 3 && (
          <div className="bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-[#DC2626] dark:text-red-400 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Cryptographic Mismatch Identified (Simulation)</span>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 mb-1">
                Anchored On-Chain Hash
              </p>
              <p className="font-mono text-[11px] text-[#16A34A] dark:text-emerald-400 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded px-2.5 py-2 break-all">
                {txHash}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 mb-1">
                Simulated Modified Record Hash
              </p>
              <p className="font-mono text-[11px] text-[#DC2626] dark:text-red-400 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded px-2.5 py-2 break-all">
                {tamperedHash}
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-medium bg-slate-900 dark:bg-[#3B82F6] text-white hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
