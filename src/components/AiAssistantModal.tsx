import React, { useState } from "react";
import { Send, ShieldCheck, RefreshCw } from "lucide-react";
import { api } from "../api/client";
import { Modal } from "./ui/EnterpriseUI";

export function AiAssistantModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/ai/analyze", { prompt });
      setAnalysis(typeof res === "string" ? res : res?.analysis || JSON.stringify(res));
    } catch (err: any) {
      setAnalysis("Unable to complete compliance analysis: " + (err.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Security & Compliance Auditor"
      subtitle="Inspect identity anchors, credential state, and audit activity via backend analysis"
      size="lg"
    >
      <div className="space-y-4">
        <form onSubmit={handleAnalyze} className="space-y-2.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Audit Query
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Summarize active credentials, identities, and recent audit activity"
              className="flex-1 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-[#3B82F6] hover:bg-blue-600 text-white rounded-md font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Run Audit</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-4 min-h-[160px] max-h-[340px] overflow-y-auto">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
            <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Audit Output</span>
          </div>
          {analysis ? (
            <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {analysis}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit a query or click Run Audit to evaluate current identities, verifiable credentials, digital documents, and blockchain anchor records.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
