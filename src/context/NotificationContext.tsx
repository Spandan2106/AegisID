import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { api } from "../api/client";

export type NotificationType = "success" | "error" | "info";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  timestamp: Date;
  read: boolean;
}

interface NotificationContextType {
  showNotification: (type: NotificationType, title: string, message?: string) => void;
  history: Notification[];
  activeNotifications: Notification[];
  clearHistory: () => void;
  markAllAsRead: () => void;
  removeActiveNotification: (id: string) => void;
  broadcastNotification: (type: NotificationType, title: string, message?: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [activeNotifications, setActiveNotifications] = useState<Notification[]>([]);
  const [history, setHistory] = useState<Notification[]>([]);
  const lastFetchRef = useRef<Date | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await api.get("/notifications");
      if (data && Array.isArray(data)) {
        const sortedData = data.sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setHistory((prev) => {
          if (prev.length > 0) {
            const prevIds = new Set(prev.map((n) => n.id));
            const newNotifs = sortedData.filter(
              (n) =>
                !prevIds.has(n.id) &&
                lastFetchRef.current &&
                new Date(n.timestamp) > lastFetchRef.current
            );

            if (newNotifs.length > 0) {
              const toActive = newNotifs.map((n) => ({
                ...n,
                timestamp: new Date(n.timestamp),
              }));
              setActiveNotifications((curr) => [...curr, ...toActive]);

              toActive.forEach((n) => {
                setTimeout(() => {
                  setActiveNotifications((curr) => curr.filter((an) => an.id !== n.id));
                }, 5000);
              });
            }
          }
          return sortedData.map((n: any) => ({
            ...n,
            timestamp: new Date(n.timestamp),
          }));
        });
        lastFetchRef.current = new Date();
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const showNotification = useCallback((type: NotificationType, title: string, message?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newNotification: Notification = {
      id,
      type,
      title,
      message,
      timestamp: new Date(),
      read: false,
    };

    setActiveNotifications((prev) => [...prev, newNotification]);
    setHistory((prev) => [newNotification, ...prev]);

    setTimeout(() => {
      setActiveNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 5000);
  }, []);

  const broadcastNotification = useCallback(
    async (type: NotificationType, title: string, message?: string) => {
      try {
        await api.post("/notifications", { type, title, message });
        await fetchNotifications();
      } catch (e) {
        console.error("Failed to broadcast notification", e);
        throw e;
      }
    },
    [fetchNotifications]
  );

  const removeActiveNotification = (id: string) => {
    setActiveNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const markAllAsRead = () => {
    setHistory((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <NotificationContext.Provider
      value={{
        showNotification,
        history,
        activeNotifications,
        clearHistory,
        markAllAsRead,
        removeActiveNotification,
        broadcastNotification,
      }}
    >
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none max-w-sm w-[calc(100vw-2rem)]">
        {activeNotifications.map((n) => (
          <div
            key={n.id}
            role="status"
            className="pointer-events-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-lg rounded-lg p-3.5 flex items-start gap-3"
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
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                {n.title}
              </h4>
              {n.message && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {n.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeActiveNotification(n.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotification must be used within a NotificationProvider");
  return context;
};
