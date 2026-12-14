import React, { useEffect } from "react";
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  MinusCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  X,
  RefreshCw,
} from "lucide-react";

/* ============================================================================
   PAGE HEADER
============================================================================ */
interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 truncate">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SECTION CARD (Single-Elevation Enterprise Container)
============================================================================ */
interface SectionCardProps {
  title?: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function SectionCard({
  title,
  subtitle,
  headerActions,
  children,
  className = "",
  noPadding = false,
}: SectionCardProps) {
  return (
    <section
      className={`bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg ${className}`}
    >
      {(title || headerActions) && (
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          {headerActions && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {headerActions}
            </div>
          )}
        </div>
      )}
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/* ============================================================================
   KPI CARD (Compact Enterprise Metric Card)
============================================================================ */
interface KpiCardProps {
  label: string;
  value: string | number;
  supportingText?: string;
  tone?: "default" | "success" | "warning" | "error" | "info";
  loading?: boolean;
  onClick?: () => void;
}

export function KpiCard({
  label,
  value,
  supportingText,
  tone = "default",
  loading = false,
  onClick,
}: KpiCardProps) {
  const valueToneClass =
    tone === "success"
      ? "text-[#16A34A] dark:text-emerald-400"
      : tone === "warning"
      ? "text-[#D97706] dark:text-amber-400"
      : tone === "error"
      ? "text-[#DC2626] dark:text-red-400"
      : tone === "info"
      ? "text-[#3B82F6] dark:text-blue-400"
      : "text-slate-900 dark:text-slate-50";

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      onClick={onClick}
      className={`w-full text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 transition-colors ${
        onClick
          ? "hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-[#182235]/60 cursor-pointer"
          : ""
      }`}
    >
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
        {label}
      </p>
      {loading ? (
        <div className="mt-2 space-y-2">
          <div className="h-7 w-16 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-3.5 w-28 bg-slate-100 dark:bg-slate-800/70 rounded animate-pulse" />
        </div>
      ) : (
        <>
          <p
            className={`text-2xl font-semibold tracking-tight tabular-nums mt-1.5 ${valueToneClass}`}
          >
            {value}
          </p>
          {supportingText && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
              {supportingText}
            </p>
          )}
        </>
      )}
    </Wrapper>
  );
}

/* ============================================================================
   STATUS INDICATOR (Accessible Icon + Label, No Garish Pill Enclosures)
============================================================================ */
type SemanticTone = "success" | "warning" | "error" | "info" | "neutral";

function resolveStatusTone(status: string): SemanticTone {
  const s = (status || "").toUpperCase();
  if (
    ["ACTIVE", "VERIFIED", "REGISTERED", "SUCCESS", "APPROVED", "CONNECTED", "CONFIRMED", "VALID"].includes(s)
  ) {
    return "success";
  }
  if (["PENDING", "SUSPENDED", "EXPIRED", "WARNING", "INACTIVE"].includes(s)) {
    return "warning";
  }
  if (["REVOKED", "REJECTED", "FAILED", "ERROR", "TAMPERED", "INVALID"].includes(s)) {
    return "error";
  }
  if (["INFO", "PROCESSING"].includes(s)) {
    return "info";
  }
  return "neutral";
}

function formatStatusLabel(status: string): string {
  if (!status) return "Unknown";
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusIndicator({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const tone = resolveStatusTone(status);
  const display = label || formatStatusLabel(status);

  const toneStyles: Record<SemanticTone, string> = {
    success: "text-[#16A34A] dark:text-emerald-400",
    warning: "text-[#D97706] dark:text-amber-400",
    error: "text-[#DC2626] dark:text-red-400",
    info: "text-[#3B82F6] dark:text-blue-400",
    neutral: "text-slate-500 dark:text-slate-400",
  };

  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning"
      ? Clock
      : tone === "error"
      ? XCircle
      : tone === "info"
      ? AlertTriangle
      : MinusCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${toneStyles[tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{display}</span>
    </span>
  );
}

/* ============================================================================
   COPY BUTTON
============================================================================ */
export function CopyButton({
  text,
  label,
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied" : "Copy to clipboard"}
      className={`inline-flex items-center gap-1.5 p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-emerald-400" />
      ) : (
        <Copy className="w-3.5 h-3.5" />
      )}
      {label && <span className="text-xs font-medium">{copied ? "Copied" : label}</span>}
    </button>
  );
}

/* ============================================================================
   PAGINATION CONTROLS
============================================================================ */
interface PaginationControlsProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export function PaginationControls({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 25, 50],
}: PaginationControlsProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  return (
    <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
      <div className="flex items-center gap-4">
        <span className="tabular-nums">
          Showing <span className="font-medium text-slate-900 dark:text-slate-200">{start}</span>
          {"–"}
          <span className="font-medium text-slate-900 dark:text-slate-200">{end}</span> of{" "}
          <span className="font-medium text-slate-900 dark:text-slate-200">{totalItems}</span>
        </span>
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <span className="mr-2 tabular-nums">
          Page <span className="font-medium text-slate-900 dark:text-slate-200">{safePage}</span> of{" "}
          <span className="font-medium text-slate-900 dark:text-slate-200">{totalPages}</span>
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   TABLE LOADING SKELETON
============================================================================ */
export function TableSkeleton({
  rows = 5,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={rowIdx} className="border-b border-slate-100 dark:border-slate-800/80">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <td key={colIdx} className="px-4 py-3.5">
              <div
                className={`h-4 bg-slate-200/80 dark:bg-slate-800 rounded animate-pulse ${
                  colIdx === 0 ? "w-28" : colIdx === columns - 1 ? "w-16 ml-auto" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/* ============================================================================
   EMPTY STATE & ERROR STATE
============================================================================ */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center">
      {icon && (
        <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="py-10 px-6 text-center flex flex-col items-center justify-center bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg">
      <XCircle className="w-8 h-8 text-[#DC2626] dark:text-red-400 mb-2.5" />
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        Unable to load data
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try again</span>
        </button>
      )}
    </div>
  );
}

/* ============================================================================
   MODAL & CONFIRMATION DIALOG
============================================================================ */
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = "md",
  children,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthClass =
    size === "sm"
      ? "max-w-sm"
      : size === "lg"
      ? "max-w-2xl"
      : size === "xl"
      ? "max-w-4xl"
      : "max-w-md";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`relative w-full ${widthClass} bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {description}
      </p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-3.5 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`px-3.5 py-2 rounded-md text-xs font-medium text-white transition-colors disabled:opacity-50 ${
            destructive
              ? "bg-[#DC2626] hover:bg-red-700"
              : "bg-[#3B82F6] hover:bg-blue-600"
          }`}
        >
          {loading ? "Processing..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/* ============================================================================
   UTILITY FORMATTERS
============================================================================ */
export function formatHash(hash?: string | null, start = 8, end = 6): string {
  if (!hash) return "—";
  if (hash.length <= start + end + 3) return hash;
  return `${hash.slice(0, start)}…${hash.slice(-end)}`;
}

export function formatCategoryLabel(value?: string | null): string {
  if (!value) return "Uncategorized";
  return value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
