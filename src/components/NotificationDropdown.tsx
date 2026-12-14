import React, { useState, useRef, useEffect } from "react";
import { Bell, CheckCircle2, AlertCircle, Info, Check, Trash2 } from "lucide-react";
import { useNotification, Notification } from "../context/NotificationContext";
import { formatDistanceToNow } from "date-fns";

export function NotificationDropdown({ setActiveTab }: { setActiveTab: (tab: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { history, markAllAsRead, clearHistory } = useNotification();

  const unreadCount = history.filter((n) => !n.read).length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleViewAll = () => {
    setIsOpen(false);
    setActiveTab("notifications");
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Notifications"
        className="relative h-8 w-8 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#182235] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 inline-flex items-center justify-center transition-colors shrink-0"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[#3B82F6] rounded-full text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-lg rounded-lg overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span className="text-xs text-[#3B82F6] dark:text-blue-400 font-medium tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={markAllAsRead}
                title="Mark all as read"
                disabled={unreadCount === 0}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={clearHistory}
                title="Clear notifications"
                disabled={history.length === 0}
                className="p-1.5 text-slate-400 hover:text-[#DC2626] dark:hover:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {history.length === 0 ? (
              <div className="py-10 px-6 text-center text-slate-500 dark:text-slate-400 text-xs">
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {history.slice(0, 12).map((n: Notification) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                      !n.read
                        ? "bg-blue-50/50 dark:bg-blue-950/20"
                        : "hover:bg-slate-50 dark:hover:bg-[#182235]/60"
                    }`}
                  >
                    {n.type === "success" && (
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    {n.type === "error" && (
                      <AlertCircle className="w-4 h-4 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5" />
                    )}
                    {n.type === "info" && (
                      <Info className="w-4 h-4 text-[#3B82F6] dark:text-blue-400 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs truncate ${
                          !n.read
                            ? "font-semibold text-slate-900 dark:text-slate-50"
                            : "font-medium text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {n.title}
                      </p>
                      {n.message && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                        {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220]/60">
            <button
              type="button"
              onClick={handleViewAll}
              className="w-full text-center text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
