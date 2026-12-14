import React, { useMemo, useState, useEffect } from "react";
import { useNotification, Notification } from "../context/NotificationContext";
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Info,
  Trash2,
  Check,
  Search,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import {
  PageHeader,
  SectionCard,
  KpiCard,
  PaginationControls,
  EmptyState,
  ConfirmDialog,
} from "../components/ui/EnterpriseUI";

export function NotificationsPage() {
  const { history, markAllAsRead, clearHistory } = useNotification();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "info" | "success" | "error">("ALL");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const unreadCount = useMemo(() => history.filter((n) => !n.read).length, [history]);
  const errorCount = useMemo(() => history.filter((n) => n.type === "error").length, [history]);

  const filteredNotifications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return history.filter((n) => {
      if (unreadOnly && n.read) return false;
      if (typeFilter !== "ALL" && n.type !== typeFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        (n.message && n.message.toLowerCase().includes(q))
      );
    });
  }, [history, searchTerm, typeFilter, unreadOnly]);

  const paginatedNotifications = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredNotifications.slice(start, start + pageSize);
  }, [filteredNotifications, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, unreadOnly]);

  const handleConfirmClear = () => {
    clearHistory();
    setConfirmClearOpen(false);
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Notifications"
        description="System alerts, administrative broadcasts, and verification updates"
        actions={
          <>
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#182235] text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear history</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Total Notifications"
          value={history.length}
          supportingText="Recorded in current workspace history"
        />
        <KpiCard
          label="Unread Alerts"
          value={unreadCount}
          supportingText={unreadCount === 0 ? "All caught up" : "Awaiting review"}
          tone={unreadCount > 0 ? "info" : "success"}
        />
        <KpiCard
          label="Errors & Warnings"
          value={errorCount}
          supportingText="Failed actions or security notices"
          tone={errorCount > 0 ? "error" : "default"}
        />
      </div>

      <SectionCard
        title="Notification Log"
        subtitle="Filter alerts by severity, read status, or keyword"
        noPadding
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search notifications..."
                className="pl-8 pr-3 py-1.5 w-52 bg-slate-50 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 text-xs">
              {(
                [
                  { key: "ALL", label: "All" },
                  { key: "info", label: "Info" },
                  { key: "success", label: "Success" },
                  { key: "error", label: "Errors" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    typeFilter === tab.key
                      ? "bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-[#3B82F6] focus:ring-[#3B82F6]"
              />
              <span>Unread only</span>
            </label>
          </div>
        }
      >
        {paginatedNotifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-5 h-5" />}
            title="No notifications found"
            description={
              searchTerm || typeFilter !== "ALL" || unreadOnly
                ? "No notifications match your active filters."
                : "You have no notifications in your history yet."
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {paginatedNotifications.map((n: Notification) => (
              <li
                key={n.id}
                className={`px-5 py-4 flex items-start gap-3.5 transition-colors ${
                  !n.read
                    ? "bg-blue-50/40 dark:bg-blue-950/20"
                    : "hover:bg-slate-50/70 dark:hover:bg-[#182235]/40"
                }`}
              >
                <div
                  className={`mt-0.5 shrink-0 ${
                    n.type === "success"
                      ? "text-[#16A34A] dark:text-emerald-400"
                      : n.type === "error"
                      ? "text-[#DC2626] dark:text-red-400"
                      : "text-[#3B82F6] dark:text-blue-400"
                  }`}
                >
                  {n.type === "success" && <CheckCircle2 className="w-4 h-4" />}
                  {n.type === "error" && <AlertCircle className="w-4 h-4" />}
                  {n.type === "info" && <Info className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <h4
                        className={`text-sm truncate ${
                          !n.read
                            ? "font-semibold text-slate-900 dark:text-slate-50"
                            : "font-medium text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {n.title}
                      </h4>
                      {!n.read && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0"
                          title="Unread"
                        />
                      )}
                    </div>
                    <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                      {format(new Date(n.timestamp), "MMM d, yyyy HH:mm")}
                    </span>
                  </div>
                  {n.message && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {n.message}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                    {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {filteredNotifications.length > 0 && (
          <PaginationControls
            totalItems={filteredNotifications.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </SectionCard>

      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleConfirmClear}
        title="Clear notification history"
        description="This removes all notifications from your local notification center history. This action cannot be undone."
        confirmLabel="Clear history"
        destructive
      />
    </div>
  );
}
