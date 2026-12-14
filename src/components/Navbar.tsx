import React, { useState, useRef, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import {
  Menu,
  Search,
  Megaphone,
  ShieldCheck,
  ChevronRight,
  X,
} from "lucide-react";
import { NotificationDropdown } from "./NotificationDropdown";
import { ProfileDropdown } from "./ProfileDropdown";
import { ComposeNotificationModal } from "./ComposeNotificationModal";
import { ThemeToggle } from "./ThemeToggle";
import { getNavItemsForRole, PAGE_METADATA } from "./Sidebar";
import { getDefaultTabForRole, getWorkspaceLabel } from "../utils/roleWorkspace";

interface NavbarProps {
  activeTab: string;
  onOpenAiModal: () => void;
  setActiveTab: (tab: string) => void;
  onOpenMobileMenu: () => void;
}

export function Navbar({
  activeTab,
  onOpenAiModal,
  setActiveTab,
  onOpenMobileMenu,
}: NavbarProps) {
  const { user } = useAuth();
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const canBroadcast = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";
  const defaultTab = getDefaultTabForRole(user?.role);
  const workspaceLabel = getWorkspaceLabel(user?.role);
  const meta = PAGE_METADATA[activeTab] || { section: workspaceLabel, title: "Overview" };
  const roleNavItems = useMemo(() => getNavItemsForRole(user?.role), [user?.role]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return roleNavItems.slice(0, 6);
    return roleNavItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
    );
  }, [searchQuery, roleNavItems]);

  const handleJump = (tabId: string) => {
    setActiveTab(tabId);
    setSearchQuery("");
    setSearchOpen(false);
  };

  return (
    <header className="h-14 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 shrink-0">
      {/* Left: Mobile Drawer Button & Role-Aware Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab(defaultTab)}
            className="hidden sm:inline text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
          >
            {workspaceLabel}
          </button>
          <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="hidden md:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {meta.section}
          </span>
          <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-50 truncate">
            {meta.title}
          </span>
        </nav>
      </div>

      {/* Right: Quick Search & Utility Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="relative hidden md:block w-56 lg:w-64" ref={searchRef}>
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchResults.length > 0) {
                handleJump(searchResults[0].id);
              } else if (e.key === "Escape") {
                setSearchOpen(false);
              }
            }}
            placeholder="Jump to workspace view..."
            aria-label="Jump to workspace view"
            className="w-full h-8 pl-8 pr-7 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#3B82F6] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {searchOpen && (
            <div className="absolute right-0 mt-1.5 w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg shadow-lg py-1.5 z-50">
              <div className="px-3 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {workspaceLabel} Navigation
              </div>
              {searchResults.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                  No matching views
                </div>
              ) : (
                searchResults.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleJump(item.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#182235] transition-colors text-left"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{item.section}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAiModal}
          title="Security & Compliance Auditor"
          className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span className="hidden xl:inline">Security Audit</span>
        </button>

        {canBroadcast && (
          <button
            type="button"
            onClick={() => setIsComposeOpen(true)}
            title="Broadcast system notification"
            className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Megaphone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden xl:inline">Broadcast</span>
          </button>
        )}

        <ThemeToggle />
        <NotificationDropdown setActiveTab={setActiveTab} />
        <ProfileDropdown setActiveTab={setActiveTab} />
      </div>

      <ComposeNotificationModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
      />
    </header>
  );
}
