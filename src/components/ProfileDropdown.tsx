import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { User, Settings, LogOut, ChevronDown } from "lucide-react";

export function ProfileDropdown({ setActiveTab }: { setActiveTab: (tab: string) => void }) {
  const { user, logout } = useAuth();
  const { showNotification } = useNotification();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    showNotification("info", "Signed Out", "Your session has been closed.");
  };

  const handleOpenSettings = () => {
    setIsOpen(false);
    setActiveTab("profile");
  };

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="h-8 pl-1.5 pr-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors shrink-0"
      >
        <span className="w-5 h-5 rounded bg-slate-900 dark:bg-[#3B82F6] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
          {initials}
        </span>
        <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
          {user?.fullName || "User"}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-lg rounded-lg overflow-hidden z-50">
          <div className="px-3.5 py-3 border-b border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">
              {user?.fullName || "User"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {user?.email || "—"}
            </p>
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
              {user?.role?.replace(/_/g, " ") || "Member"}
            </p>
          </div>

          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              onClick={handleOpenSettings}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#182235] rounded-md transition-colors text-left"
            >
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Profile</span>
            </button>
            <button
              type="button"
              onClick={handleOpenSettings}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#182235] rounded-md transition-colors text-left"
            >
              <Settings className="w-3.5 h-3.5 text-slate-400" />
              <span>Account Settings</span>
            </button>
          </div>

          <div className="p-1.5 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
