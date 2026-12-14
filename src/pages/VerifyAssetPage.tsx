import React, { useState, useEffect } from "react";
import { digitalAssetApi } from "../services/digitalAssetApi";
import { format } from "date-fns";
import {
  Search,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Maximize2,
} from "lucide-react";
import { FilePreview } from "../components/FilePreview";
import {
  PageHeader,
  SectionCard,
  StatusIndicator,
  CopyButton,
  Modal,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";

export function VerifyAssetPage({ initialAssetId }: { initialAssetId?: string }) {
  const [assetId, setAssetId] = useState(initialAssetId || "");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<boolean | null>(null);
  const [showFullPreview, setShowFullPreview] = useState(false);

  const handleSearchById = async (id: string) => {
    if (!id.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setVerificationResult(null);
    try {
      const data = await digitalAssetApi.getDigitalAsset(id.trim());
      setResult(data);
    } catch (err: any) {
      if (
        err.message?.includes("404") ||
        err.message?.toLowerCase().includes("not found")
      ) {
        setError("NOT_FOUND");
      } else {
        setError(err.message || "An error occurred while looking up the document.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idParam = initialAssetId || params.get("assetId");
    if (idParam) {
      setAssetId(idParam);
      handleSearchById(idParam);
    }
  }, [initialAssetId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearchById(assetId);
  };

  const handleVerifyIntegrity = async () => {
    if (!result) return;
    setVerifying(true);
    try {
      await digitalAssetApi.verifyDigitalAsset(result.assetId || String(result.id));
      setVerificationResult(true);
    } catch {
      setVerificationResult(false);
    } finally {
      setVerifying(false);
    }
  };

  const fileUrl = result
    ? digitalAssetApi.getDigitalAssetFileUrl(result.assetId || String(result.id))
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verify Document"
        description="Locate a registered digital document by its Document ID and verify cryptographic integrity"
      />

      {/* Search Card */}
      <SectionCard
        title="Document Lookup"
        subtitle="Enter an Asset ID (e.g. AST-2026-F981CBA2) or numeric record ID"
      >
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              required
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              disabled={loading}
              placeholder="AST-2026-F981CBA2"
              className="w-full h-10 pl-9 pr-4 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !assetId.trim()}
            className="h-10 px-5 bg-[#3B82F6] hover:bg-blue-600 text-white rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? "Searching..." : "Locate Document"}</span>
          </button>
        </form>
      </SectionCard>

      {loading && (
        <SectionCard>
          <div className="py-10 flex flex-col items-center justify-center gap-3">
            <div className="w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-[#3B82F6] animate-spin" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Querying document registry...
            </p>
          </div>
        </SectionCard>
      )}

      {error === "NOT_FOUND" && (
        <SectionCard>
          <div className="py-10 text-center space-y-2">
            <XCircle className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Document Not Found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              No registered document matches "{assetId}". Check the identifier and try again.
            </p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setAssetId("");
              }}
              className="mt-2 px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Reset Search
            </button>
          </div>
        </SectionCard>
      )}

      {error && error !== "NOT_FOUND" && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
          {error}
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Document Metadata & Integrity Verification */}
          <SectionCard
            title={result.assetName || "Registered Document"}
            subtitle={`Document ID: ${result.assetId || result.id}`}
            className="lg:col-span-3"
            headerActions={
              <div className="flex items-center gap-2">
                <CopyButton text={result.assetId || String(result.id)} label="Copy ID" />
                <StatusIndicator status={result.status || "REGISTERED"} />
              </div>
            }
          >
            <div className="space-y-5">
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Category</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {formatCategoryLabel(result.assetType)}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">File Name</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {result.fileName || "—"}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Format</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">
                    {result.fileFormat || "—"}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Registered On</span>
                  <span className="tabular-nums text-slate-900 dark:text-slate-100">
                    {result.createdAt
                      ? format(new Date(result.createdAt), "MMM d, yyyy HH:mm")
                      : "—"}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">SHA-256 Digest</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
                      {result.assetHash || "—"}
                    </span>
                    {result.assetHash && <CopyButton text={result.assetHash} />}
                  </div>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Blockchain Anchor</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[11px] text-[#3B82F6] dark:text-blue-400 truncate max-w-[220px]">
                      {result.blockchainTxHash || "—"}
                    </span>
                    {result.blockchainTxHash && <CopyButton text={result.blockchainTxHash} />}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleVerifyIntegrity}
                  disabled={verifying}
                  className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{verifying ? "Verifying..." : "Verify Integrity"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setAssetId("");
                    setVerificationResult(null);
                  }}
                  className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Verify Another
                </button>
              </div>

              {verificationResult === true && (
                <div className="p-3.5 rounded-md bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Integrity Verified
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      The document matches its anchored cryptographic hash on record.
                    </p>
                  </div>
                </div>
              )}

              {verificationResult === false && (
                <div className="p-3.5 rounded-md bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Integrity Check Failed
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      The file hash does not match the original anchored digest.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          {/* Right: Inline File Preview */}
          <SectionCard
            title="Document Preview"
            subtitle={result.fileName || "Attached visual artifact"}
            className="lg:col-span-2"
            headerActions={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFullPreview(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Expand</span>
                </button>
                {fileUrl && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
                  >
                    <span>Raw</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            }
          >
            <FilePreview
              fileName={result.fileName || result.assetName}
              fileFormat={result.fileFormat}
              fileUrl={fileUrl}
              className="w-full min-h-[260px]"
            />
          </SectionCard>
        </div>
      )}

      <Modal
        isOpen={showFullPreview && Boolean(result)}
        onClose={() => setShowFullPreview(false)}
        title={result?.assetName || "Document Preview"}
        subtitle={result?.fileName || result?.assetId}
        size="xl"
      >
        {result && (
          <FilePreview
            fileName={result.fileName || result.assetName}
            fileFormat={result.fileFormat}
            fileUrl={fileUrl}
            className="w-full min-h-[420px]"
          />
        )}
      </Modal>
    </div>
  );
}
