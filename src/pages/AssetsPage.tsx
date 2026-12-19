import React, { useEffect, useState, useMemo, useRef } from "react";
import { api } from "../api/client";
import { digitalAssetApi } from "../services/digitalAssetApi";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { format } from "date-fns";
import {
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  PauseCircle,
  PlayCircle,
  Send,
  Eye,
  Upload,
  LayoutList,
  LayoutGrid,
  FileText,
  ArrowUpDown,
  X,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { BlockchainProofModal } from "../components/BlockchainProofModal";
import { FilePreview } from "../components/FilePreview";
import { AssetMetadataEditor, MetadataEntry } from "../components/AssetMetadataEditor";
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
  formatCategoryLabel,
  formatHash,
  formatFileSize,
} from "../components/ui/EnterpriseUI";

interface AssetsPageProps {
  initialOpenUpload?: boolean;
  onConsumeInitialUpload?: () => void;
  onVerifyAsset?: (assetId: string) => void;
}

const CATEGORIES = [
  "IntellectualProperty",
  "FinancialInstrument",
  "DigitalIP",
  "IdentityRecord",
  "Certificate",
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "pdf", "doc", "docx", "webp"];

export function AssetsPage({
  initialOpenUpload = false,
  onConsumeInitialUpload,
  onVerifyAsset,
}: AssetsPageProps) {
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Filters, sorting, view mode, pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: "",
    end: "",
  });
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name_asc" | "name_desc" | "category">(
    "newest"
  );
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals & Drawers
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [transferUserId, setTransferUserId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [selectedAssetDetails, setSelectedAssetDetails] = useState<any | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [proofModal, setProofModal] = useState<{ isOpen: boolean; id: number | null }>({
    isOpen: false,
    id: null,
  });

  // Upload Form State
  const [form, setForm] = useState({
    userId: user?.id ? String(user.id) : "",
    assetName: "",
    assetDescription: "",
    assetType: "IntellectualProperty",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [metadata, setMetadata] = useState<MetadataEntry[]>([]);
  const [createdAssetId, setCreatedAssetId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canManageAssets = ["SUPER_ADMIN", "ADMIN", "ISSUER"].includes(user?.role || "");
  const canUploadAssets = Boolean(user);

  useEffect(() => {
    if (initialOpenUpload && canUploadAssets) {
      setShowUploadModal(true);
      onConsumeInitialUpload?.();
    }
  }, [initialOpenUpload, canUploadAssets, onConsumeInitialUpload]);

  async function loadAssets() {
    setLoading(true);
    setError(null);
    try {
      const data = await digitalAssetApi.getDigitalAssets();
      setAssets(Array.isArray(data) ? data : []);
    } catch (err: any) {
      const msg = err.message || "Could not load documents.";
      setError(msg);
      showNotification("error", "Load Failed", msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssets();
  }, []);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterType, filterStatus, dateRange.start, dateRange.end, sortBy]);

  const kpis = useMemo(() => {
    const active = assets.filter(
      (a) => a.status === "ACTIVE" || a.status === "REGISTERED"
    ).length;
    const suspended = assets.filter((a) => a.status === "SUSPENDED").length;
    const categories = new Set(assets.map((a) => a.assetType).filter(Boolean)).size;
    return { total: assets.length, active, suspended, categories };
  }, [assets]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = assets.filter((a) => {
      if (filterType !== "ALL" && a.assetType !== filterType) return false;
      if (filterStatus !== "ALL" && (a.status || "REGISTERED") !== filterStatus) return false;

      if (q) {
        const haystack = [
          a.assetName,
          a.assetId,
          `AST-${a.id}`,
          a.fileName,
          a.assetType,
          a.assetHash,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (dateRange.start && a.createdAt) {
        if (new Date(a.createdAt) < new Date(dateRange.start)) return false;
      }
      if (dateRange.end && a.createdAt) {
        const endDate = new Date(dateRange.end);
        endDate.setDate(endDate.getDate() + 1);
        if (new Date(a.createdAt) >= endDate) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === "oldest") {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === "name_asc") {
        return (a.assetName || "").localeCompare(b.assetName || "");
      }
      if (sortBy === "name_desc") {
        return (b.assetName || "").localeCompare(a.assetName || "");
      }
      return (a.assetType || "").localeCompare(b.assetType || "");
    });
  }, [assets, searchQuery, filterType, filterStatus, dateRange, sortBy]);

  const paginatedAssets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, currentPage, pageSize]);

  const hasActiveFilters =
    Boolean(searchQuery) ||
    filterType !== "ALL" ||
    filterStatus !== "ALL" ||
    Boolean(dateRange.start) ||
    Boolean(dateRange.end);

  const clearFilters = () => {
    setSearchQuery("");
    setFilterType("ALL");
    setFilterStatus("ALL");
    setDateRange({ start: "", end: "" });
  };

  const validateAndSelectFile = (file: File | null) => {
    setFileError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setFileError(`Unsupported format (.${ext}). Allowed: JPG, PNG, WEBP, PDF, DOC, DOCX.`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("File exceeds the 10 MB maximum size limit.");
      return;
    }
    setSelectedFile(file);
    if (!form.assetName) {
      setForm((prev) => ({
        ...prev,
        assetName: file.name.replace(/\.[^/.]+$/, ""),
      }));
    }
  };

  const handleAction = async (id: number, action: string, data?: any) => {
    setActionLoading(id);
    try {
      await api.put(`/assets/${id}/${action}`, data);
      await loadAssets();
      if (action === "transfer") {
        setShowTransferModal(false);
        setTransferUserId("");
        setSelectedAssetId(null);
      } else if (action === "delete") {
        setDeleteTarget(null);
        if (selectedAssetDetails && selectedAssetDetails.id === id) {
          setSelectedAssetDetails(null);
        }
      }
      showNotification(
        "success",
        "Document Updated",
        `Action "${action}" completed for document #${id}.`
      );
    } catch (err: any) {
      showNotification("error", "Action Failed", err.message || `Could not ${action} document.`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenDetails = async (asset: any) => {
    setDetailsLoading(true);
    setSelectedAssetDetails(asset);
    try {
      const details = await digitalAssetApi.getDigitalAsset(asset.assetId || String(asset.id));
      setSelectedAssetDetails(details);
    } catch (err: any) {
      showNotification("error", "Fetch Failed", err.message || "Could not load full details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFileError("Please select or drop a file to upload.");
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(25);
    const progressTimer = setInterval(() => {
      setUploadProgress((p) => (p < 85 ? p + 15 : p));
    }, 250);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("assetName", form.assetName);
      formData.append("description", form.assetDescription);
      formData.append("assetType", form.assetType);
      formData.append("ownerId", String(form.userId));
      const cleanMetadata = metadata.filter((m) => m.key.trim() && m.value.trim());
      if (cleanMetadata.length > 0) {
        formData.append("customMetadata", JSON.stringify(cleanMetadata));
      }

      const data = await digitalAssetApi.uploadDigitalAsset(formData);
      setUploadProgress(100);
      setCreatedAssetId(data.assetId || String(data.id) || "AST-CREATED");
      setForm({
        userId: user?.id ? String(user.id) : "",
        assetName: "",
        assetDescription: "",
        assetType: "IntellectualProperty",
      });
      setSelectedFile(null);
      setMetadata([]);
      await loadAssets();
      showNotification(
        "success",
        "Document Uploaded",
        "File uploaded and hashed. Submit for authorized issuer review to obtain a verified digital credential."
      );
    } catch (err: any) {
      showNotification("error", "Upload Failed", err.message || "Document upload failed.");
    } finally {
      clearInterval(progressTimer);
      setIsSubmitting(false);
      setTimeout(() => setUploadProgress(0), 400);
    }
  };

  const handleVerifyNav = (idStr: string) => {
    if (onVerifyAsset) {
      onVerifyAsset(idStr);
    } else {
      window.location.href = `/verify-asset?assetId=${encodeURIComponent(idStr)}`;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Documents"
        description="Upload documents, inspect previews, and check cryptographic hashes. Uploading alone does not imply verified ownership until approved by an authorized issuer."
        actions={
          <>
            <button
              type="button"
              onClick={loadAssets}
              disabled={loading}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            {canUploadAssets && (
              <button
                type="button"
                onClick={() => {
                  setCreatedAssetId(null);
                  setFileError(null);
                  setShowUploadModal(true);
                }}
                className="h-9 px-3.5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Upload Document</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadAssets} />}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Documents" value={kpis.total} loading={loading} />
        <KpiCard label="Verified / Active" value={kpis.active} tone="success" loading={loading} />
        <KpiCard
          label="Suspended"
          value={kpis.suspended}
          tone={kpis.suspended > 0 ? "warning" : "default"}
          loading={loading}
        />
        <KpiCard label="Categories Represented" value={kpis.categories} loading={loading} />
      </div>

      {/* Main Document Registry Card */}
      <SectionCard noPadding>
        {/* Filter & View Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by document name, ID, file, or hash..."
                className="w-full h-9 pl-8 pr-8 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#3B82F6]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                aria-label="Filter by category"
                className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {formatCategoryLabel(c)}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter by status"
                className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>

              <div className="inline-flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Sort documents"
                  className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="name_asc">Name (A–Z)</option>
                  <option value="name_desc">Name (Z–A)</option>
                  <option value="category">Category</option>
                </select>
              </div>

              {/* View Toggle */}
              <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  title="Table view"
                  aria-label="Table view"
                  className={`p-1.5 rounded transition-colors ${
                    viewMode === "table"
                      ? "bg-white dark:bg-[#182235] text-slate-900 dark:text-slate-100 shadow-xs"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Grid view"
                  aria-label="Grid view"
                  className={`p-1.5 rounded transition-colors ${
                    viewMode === "grid"
                      ? "bg-white dark:bg-[#182235] text-slate-900 dark:text-slate-100 shadow-xs"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Date Range Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">Uploaded:</span>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange((prev) => ({ ...prev, start: e.target.value }))}
                aria-label="Start date"
                className="h-8 px-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange((prev) => ({ ...prev, end: e.target.value }))}
                aria-label="End date"
                className="h-8 px-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              />
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline ml-1"
                >
                  Clear filters
                </button>
              )}
            </div>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredAndSorted.length} {filteredAndSorted.length === 1 ? "document" : "documents"}
            </span>
          </div>
        </div>

        {/* Table View */}
        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3">Document</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">File / Format</th>
                  <th className="px-4 py-3">Upload Date</th>
                  <th className="px-4 py-3">Verification Status</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {loading ? (
                  <TableSkeleton rows={5} columns={7} />
                ) : paginatedAssets.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState
                        icon={<FileText className="w-5 h-5" />}
                        title={hasActiveFilters ? "No matching documents" : "No documents registered"}
                        description={
                          hasActiveFilters
                            ? "Try adjusting your search or filter criteria."
                            : "Upload a digital document to generate a cryptographic hash and anchor it on the ledger."
                        }
                        action={
                          hasActiveFilters ? (
                            <button
                              type="button"
                              onClick={clearFilters}
                              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              Reset Filters
                            </button>
                          ) : canManageAssets ? (
                            <button
                              type="button"
                              onClick={() => setShowUploadModal(true)}
                              className="px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium"
                            >
                              Upload Document
                            </button>
                          ) : undefined
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedAssets.map((a) => {
                    const docCode = a.assetId || `AST-${a.id}`;
                    return (
                      <tr
                        key={a.id}
                        onClick={() => handleOpenDetails(a)}
                        className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {a.assetName}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {docCode}
                            </span>
                            <CopyButton text={docCode} />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatCategoryLabel(a.assetType)}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          <div className="truncate max-w-[180px]" title={a.fileName || undefined}>
                            {a.fileName || "—"}
                          </div>
                          {a.fileFormat && (
                            <div className="font-mono text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                              {a.fileFormat}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {a.createdAt ? format(new Date(a.createdAt), "MMM d, yyyy") : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <StatusIndicator status={a.status || "REGISTERED"} />
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          User #{a.userId}
                        </td>
                        <td
                          className="px-5 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(a)}
                              title="Preview & details"
                              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyNav(docCode)}
                              title="Verify document"
                              className="p-1.5 rounded text-[#3B82F6] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                            </button>
                            {canManageAssets && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedAssetId(a.id);
                                    setShowTransferModal(true);
                                  }}
                                  disabled={actionLoading === a.id}
                                  title="Transfer ownership"
                                  className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                </button>
                                {a.status === "ACTIVE" ? (
                                  <button
                                    type="button"
                                    onClick={() => handleAction(a.id, "suspend")}
                                    disabled={actionLoading === a.id}
                                    title="Suspend document"
                                    className="p-1.5 rounded text-[#D97706] dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors disabled:opacity-40"
                                  >
                                    <PauseCircle className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleAction(a.id, "activate")}
                                    disabled={actionLoading === a.id}
                                    title="Activate document"
                                    className="p-1.5 rounded text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-40"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(a)}
                                  disabled={actionLoading === a.id}
                                  title="Delete document"
                                  className="p-1.5 rounded text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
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
        ) : (
          /* Grid View */
          <div className="p-5">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-52 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse"
                  />
                ))}
              </div>
            ) : paginatedAssets.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-5 h-5" />}
                title="No matching documents"
                description="Adjust your search or filters to view registered documents."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedAssets.map((a) => {
                  const docCode = a.assetId || `AST-${a.id}`;
                  return (
                    <div
                      key={a.id}
                      onClick={() => handleOpenDetails(a)}
                      className="border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-[#0B1220] transition-colors cursor-pointer flex flex-col"
                    >
                      <FilePreview
                        fileName={a.fileName || a.assetName}
                        fileFormat={a.fileFormat}
                        fileUrl={digitalAssetApi.getDigitalAssetFileUrl(docCode)}
                        className="h-36 rounded-none border-0 border-b border-slate-200 dark:border-slate-800"
                      />
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                              {a.assetName}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {formatCategoryLabel(a.assetType)} ·{" "}
                            <span className="font-mono">{docCode}</span>
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                          <StatusIndicator status={a.status || "REGISTERED"} />
                          <div
                            className="flex items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleVerifyNav(docCode)}
                              className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(a)}
                              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
                            >
                              Details
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {!loading && filteredAndSorted.length > 0 && (
          <PaginationControls
            totalItems={filteredAndSorted.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </SectionCard>

      {/* Upload Document Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => !isSubmitting && setShowUploadModal(false)}
        title={createdAssetId ? "Document Registered" : "Upload Digital Document"}
        subtitle={
          createdAssetId
            ? "Cryptographic hash anchored to AegisIDRegistry"
            : "Upload a file and register its immutable metadata on the ledger"
        }
        size="lg"
      >
        {createdAssetId ? (
          <div className="space-y-5">
            <div className="p-4 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Registration Confirmed
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  The document hash has been generated and anchored to the registry.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Assigned Document ID
                </p>
                <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {createdAssetId}
                </p>
              </div>
              <CopyButton text={createdAssetId} label="Copy ID" />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const id = createdAssetId;
                  setShowUploadModal(false);
                  setCreatedAssetId(null);
                  handleVerifyNav(id);
                }}
                className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Open Verification
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setCreatedAssetId(null);
                }}
                className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {/* Drag & Drop Zone */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Document File
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0] || null;
                  validateAndSelectFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? "border-[#3B82F6] bg-blue-50/50 dark:bg-blue-950/20"
                    : "border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0B1220] hover:border-slate-400 dark:hover:border-slate-600"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx"
                  disabled={isSubmitting}
                  onChange={(e) => validateAndSelectFile(e.target.files?.[0] || null)}
                />
                {selectedFile ? (
                  <div className="flex items-center justify-between gap-3 text-left">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-[#3B82F6]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatFileSize(selectedFile.size)} ·{" "}
                          {selectedFile.type || "Document"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                      }}
                      className="p-1.5 rounded text-slate-400 hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      title="Remove file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Upload className="w-5 h-5 text-slate-400 mx-auto" />
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Drop a file here, or click to browse
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Supported: PDF, JPG, PNG, WEBP, DOC, DOCX · Max 10 MB
                    </p>
                  </div>
                )}
              </div>
              {fileError && (
                <p className="text-xs text-[#DC2626] dark:text-red-400 mt-1.5">{fileError}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Document Title
                </label>
                <input
                  type="text"
                  required
                  disabled={isSubmitting}
                  value={form.assetName}
                  onChange={(e) => setForm({ ...form, assetName: e.target.value })}
                  placeholder="Enterprise IP Certificate #402"
                  className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  required
                  disabled={isSubmitting}
                  value={form.assetType}
                  onChange={(e) => setForm({ ...form, assetType: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {formatCategoryLabel(c)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Owner User ID
                </label>
                <input
                  type="number"
                  required
                  disabled={isSubmitting}
                  value={form.userId}
                  onChange={(e) => setForm({ ...form, userId: e.target.value })}
                  placeholder="e.g. 5"
                  className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  disabled={isSubmitting}
                  value={form.assetDescription}
                  onChange={(e) => setForm({ ...form, assetDescription: e.target.value })}
                  placeholder="Brief summary of document purpose"
                  className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] disabled:opacity-50"
                />
              </div>
            </div>

            <AssetMetadataEditor metadata={metadata} onChange={setMetadata} />

            {isSubmitting && uploadProgress > 0 && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Uploading and anchoring document...</span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#3B82F6] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowUploadModal(false)}
                className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Uploading..." : "Upload & Anchor"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Transfer Ownership Modal */}
      <Modal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title="Transfer Document Ownership"
        subtitle="Reassign ownership of this document to another user ID"
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (selectedAssetId) {
              handleAction(selectedAssetId, "transfer", { newUserId: transferUserId });
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target User ID
            </label>
            <input
              type="number"
              required
              value={transferUserId}
              onChange={(e) => setTransferUserId(e.target.value)}
              placeholder="e.g. 5"
              className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowTransferModal(false);
                setTransferUserId("");
                setSelectedAssetId(null);
              }}
              className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium"
            >
              Confirm Transfer
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleAction(deleteTarget.id, "delete")}
        title="Delete Document"
        description={`Are you sure you want to delete "${deleteTarget?.assetName}"? This will remove the document from the active registry and record a deletion event on the ledger.`}
        confirmLabel="Delete Document"
        destructive
        loading={actionLoading === deleteTarget?.id}
      />

      {/* Document Details & Preview Slide-Over */}
      {selectedAssetDetails && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setSelectedAssetDetails(null)}
          />
          <aside className="relative w-full max-w-lg bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 h-full shadow-2xl flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {selectedAssetDetails.assetName}
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedAssetDetails.assetId || `AST-${selectedAssetDetails.id}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAssetDetails(null)}
                aria-label="Close document details"
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {detailsLoading ? (
                <div className="space-y-3">
                  <div className="h-44 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                  <div className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                </div>
              ) : (
                <>
                  {/* Document Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Document Preview
                      </h4>
                      <a
                        href={digitalAssetApi.getDigitalAssetFileUrl(
                          selectedAssetDetails.assetId || String(selectedAssetDetails.id)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
                      >
                        <span>Open raw file</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <FilePreview
                      fileName={selectedAssetDetails.fileName || selectedAssetDetails.assetName}
                      fileFormat={selectedAssetDetails.fileFormat}
                      fileUrl={digitalAssetApi.getDigitalAssetFileUrl(
                        selectedAssetDetails.assetId || String(selectedAssetDetails.id)
                      )}
                      className="w-full min-h-[200px]"
                    />
                  </div>

                  {/* Metadata Summary */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Status</span>
                      <StatusIndicator status={selectedAssetDetails.status || "REGISTERED"} />
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Category</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {formatCategoryLabel(selectedAssetDetails.assetType)}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Owner</span>
                      <span className="font-mono text-slate-900 dark:text-slate-100">
                        User #{selectedAssetDetails.userId}
                        User #{selectedAssetDetails.ownerId ?? selectedAssetDetails.userId}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">File Name</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[220px]">
                        {selectedAssetDetails.fileName || "—"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Uploaded</span>
                      <span className="tabular-nums text-slate-900 dark:text-slate-100">
                        {selectedAssetDetails.createdAt
                          ? format(new Date(selectedAssetDetails.createdAt), "MMM d, yyyy HH:mm")
                          : "—"}
                      </span>
                    </div>
                  </div>

                  {/* Cryptographic Verification Hashes */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Cryptographic Proof
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          setProofModal({ isOpen: true, id: selectedAssetDetails.id })
                        }
                        className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
                      >
                        Inspect on-chain proof
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            SHA-256 Digest
                          </span>
                          <CopyButton text={selectedAssetDetails.assetHash || ""} />
                        </div>
                        <p className="font-mono text-[11px] text-slate-800 dark:text-slate-200 break-all">
                          {selectedAssetDetails.assetHash || "—"}
                        </p>
                      </div>

                      <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Blockchain Transaction Hash
                          </span>
                          <CopyButton text={selectedAssetDetails.blockchainTxHash || ""} />
                        </div>
                        <p className="font-mono text-[11px] text-[#3B82F6] dark:text-blue-400 break-all">
                          {selectedAssetDetails.blockchainTxHash || "—"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Custom Metadata */}
                  {Array.isArray(selectedAssetDetails.customMetadata) &&
                    selectedAssetDetails.customMetadata.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Custom Metadata
                        </h4>
                        <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                          {selectedAssetDetails.customMetadata.map((m: any, idx: number) => (
                            <div
                              key={idx}
                              className="px-4 py-2 flex items-center justify-between gap-4"
                            >
                              <span className="text-slate-500 dark:text-slate-400">{m.key}</span>
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {m.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220]/60 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleVerifyNav(
                    selectedAssetDetails.assetId || String(selectedAssetDetails.id)
                  )
                }
                className="px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verify Integrity</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedAssetDetails(null)}
                className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </aside>
        </div>
      )}

      {proofModal.isOpen && proofModal.id && (
        <BlockchainProofModal
          isOpen={proofModal.isOpen}
          onClose={() => setProofModal({ isOpen: false, id: null })}
          entityType="asset"
          entityId={proofModal.id}
        />
      )}
    </div>
  );
}
