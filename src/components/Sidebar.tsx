import React from "react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import {
  LayoutDashboard,
  FolderKanban,
  Fingerprint,
  Award,
  ShieldCheck,
  FileSearch,
  History,
  Lock,
  Building2,
  Users,
  Settings,
  Bell,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  X,
  ClipboardList,
  FileCheck2,
  UserCheck,
  KeyRound,
  Activity,
  Globe,
} from "lucide-react";
import {
  resolveWorkspaceRole,
  getDefaultTabForRole,
  getWorkspaceLabel,
} from "../utils/roleWorkspace";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
}

const USER_NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Identity Overview", icon: LayoutDashboard, section: "Workspace" },
  { id: "assets", label: "My Documents", icon: FolderKanban, section: "Workspace" },
  { id: "user-requests", label: "Verification Requests", icon: ClipboardList, section: "Workspace" },
  { id: "credentials", label: "My Credentials", icon: Award, section: "Workspace" },
  { id: "verify-asset", label: "Verify Document", icon: FileSearch, section: "Verification" },
  { id: "verification", label: "Verification History", icon: ShieldCheck, section: "Verification" },
  { id: "public-verify", label: "Public Verifier", icon: Globe, section: "Verification" },
  { id: "identity", label: "Personal Identity (DID)", icon: Fingerprint, section: "Security & Account" },
  { id: "audit", label: "Activity History", icon: History, section: "Security & Account" },
  { id: "notifications", label: "Notifications", icon: Bell, section: "Security & Account" },
  { id: "profile", label: "Profile & Security", icon: Settings, section: "Security & Account" },
];

const ISSUER_NAV_ITEMS: NavItem[] = [
  { id: "issuer-overview", label: "Issuer Overview", icon: LayoutDashboard, section: "Verification Desk" },
  { id: "issuer-queue", label: "Incoming Requests", icon: ClipboardList, section: "Verification Desk" },
  { id: "issuer-review", label: "Document Review", icon: FileCheck2, section: "Verification Desk" },
  { id: "identity", label: "Identity Verification", icon: Fingerprint, section: "Verification Desk" },
  { id: "credentials", label: "Credential Issuance", icon: Award, section: "Credentials & Records" },
  { id: "verification", label: "Verification History", icon: ShieldCheck, section: "Credentials & Records" },
  { id: "assets", label: "Document Repository", icon: FolderKanban, section: "Credentials & Records" },
  { id: "public-verify", label: "Public Verifier", icon: Globe, section: "Credentials & Records" },
  { id: "audit", label: "Audit Logs", icon: History, section: "Governance" },
  { id: "blockchain", label: "Ledger & Anchors", icon: Lock, section: "Governance" },
  { id: "notifications", label: "Notifications", icon: Bell, section: "Account" },
  { id: "profile", label: "Reviewer Profile", icon: Settings, section: "Account" },
];

const INSTITUTION_ADMIN_NAV_ITEMS: NavItem[] = [
  { id: "institution-overview", label: "Institution Overview", icon: LayoutDashboard, section: "Institution" },
  { id: "institution-profile", label: "Profile & Methods", icon: KeyRound, section: "Institution" },
  { id: "institution-reviewers", label: "Reviewer Management", icon: UserCheck, section: "Institution" },
  { id: "issuer-queue", label: "Verification Queue", icon: ClipboardList, section: "Operations" },
  { id: "credentials", label: "Issuer Credentials", icon: Award, section: "Operations" },
  { id: "verification", label: "Verification History", icon: ShieldCheck, section: "Operations" },
  { id: "audit", label: "Audit Logs", icon: History, section: "Security" },
  { id: "blockchain", label: "Ledger & Key Status", icon: Lock, section: "Security" },
  { id: "notifications", label: "Notifications", icon: Bell, section: "Account" },
  { id: "profile", label: "Settings", icon: Settings, section: "Account" },
];

const PLATFORM_ADMIN_NAV_ITEMS: NavItem[] = [
  { id: "platform-overview", label: "Platform Overview", icon: LayoutDashboard, section: "Platform Governance" },
  { id: "platform-institutions", label: "Institution Management", icon: Building2, section: "Platform Governance" },
  { id: "admin", label: "User & Access Approvals", icon: Users, section: "Platform Governance" },
  { id: "platform-monitoring", label: "Risk & Dispute Monitor", icon: Activity, section: "Platform Governance" },
  { id: "issuer-queue", label: "Verification Monitoring", icon: ClipboardList, section: "Global Registries" },
  { id: "credentials", label: "Issued Credentials", icon: Award, section: "Global Registries" },
  { id: "identity", label: "Identity Registry", icon: Fingerprint, section: "Global Registries" },
  { id: "assets", label: "Document Vault", icon: FolderKanban, section: "Global Registries" },
  { id: "audit", label: "Audit Logs", icon: History, section: "Security" },
  { id: "blockchain", label: "Blockchain Ledger", icon: Lock, section: "Security" },
  { id: "public-verify", label: "Public Verifier", icon: Globe, section: "Security" },
  { id: "notifications", label: "Notifications", icon: Bell, section: "Account" },
  { id: "profile", label: "Platform Settings", icon: Settings, section: "Account" },
];

export function getNavItemsForRole(rawRole?: string | null): NavItem[] {
  const ws = resolveWorkspaceRole(rawRole);
  switch (ws) {
    case "PLATFORM_ADMIN":
      return PLATFORM_ADMIN_NAV_ITEMS;
    case "INSTITUTION_ADMIN":
      return INSTITUTION_ADMIN_NAV_ITEMS;
    case "ISSUER":
      return ISSUER_NAV_ITEMS;
    case "USER":
    default:
      return USER_NAV_ITEMS;
  }
}

export const PAGE_METADATA: Record<string, { section: string; title: string }> = {
  dashboard: { section: "Document Owner", title: "Identity Overview" },
  "user-requests": { section: "Document Owner", title: "Verification Requests" },
  "issuer-overview": { section: "Issuer Workspace", title: "Issuer Overview" },
  "issuer-queue": { section: "Verification Desk", title: "Verification Requests" },
  "issuer-review": { section: "Verification Desk", title: "Document & Identity Review" },
  "institution-overview": { section: "Institution Admin", title: "Institution Overview" },
  "institution-profile": { section: "Institution Admin", title: "Profile, Methods & Keys" },
  "institution-reviewers": { section: "Institution Admin", title: "Reviewer Management" },
  "platform-overview": { section: "Platform Admin", title: "Platform Overview" },
  "platform-institutions": { section: "Platform Admin", title: "Institution Management" },
  "platform-monitoring": { section: "Platform Admin", title: "Risk & Dispute Monitoring" },
  assets: { section: "Documents", title: "My Documents" },
  identity: { section: "Identity", title: "Decentralized Identity (DID)" },
  credentials: { section: "Credentials", title: "Digital Credentials" },
  verification: { section: "Verification", title: "Verification History" },
  "verify-asset": { section: "Verification", title: "Verify Document" },
  "public-verify": { section: "Public Portal", title: "Public Credential Verifier" },
  organizations: { section: "Governance", title: "Organizations" },
  admin: { section: "Platform Admin", title: "User & Access Approvals" },
  blockchain: { section: "Security", title: "Blockchain Ledger" },
  audit: { section: "Audit & Security", title: "Audit Logs" },
  notifications: { section: "Account", title: "Notifications" },
  profile: { section: "Account", title: "Profile & Settings" },
};

// Backwards-compatible export if referenced elsewhere
export const APP_NAV_ITEMS = USER_NAV_ITEMS;

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeTab,
  setActiveTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user, logout } = useAuth();
  const { showNotification } = useNotification();

  const visibleItems = getNavItemsForRole(user?.role);
  const sectionOrder = Array.from(new Set(visibleItems.map((i) => i.section)));
  const defaultTab = getDefaultTabForRole(user?.role);
  const workspaceLabel = getWorkspaceLabel(user?.role);

  const handleSelect = (id: string) => {
    setActiveTab(id);
    onCloseMobile();
  };

  const handleLogout = () => {
    onCloseMobile();
    logout();
    showNotification("info", "Signed Out", "Your session has been closed.");
  };

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 select-none">
        {/* Brand Header */}
        <div
          className={`h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center shrink-0 ${
            isCompact ? "justify-center" : "justify-between"
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect(defaultTab)}
            className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none"
          >
            <div className="w-7 h-7 rounded-md bg-[#0B1220] dark:bg-[#3B82F6] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <span className="block text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-none">
                  AegisID
                </span>
                <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {workspaceLabel}
                </span>
              </div>
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Role-Aware Navigation Groups */}
        <nav
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5"
          aria-label="Primary navigation"
        >
          {sectionOrder.map((sectionName) => {
            const items = visibleItems.filter((i) => i.section === sectionName);
            if (items.length === 0) return null;
            return (
              <div key={sectionName} className="space-y-0.5">
                {!isCompact && (
                  <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    {sectionName}
                  </div>
                )}
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={isCompact ? item.label : undefined}
                      className={`w-full flex items-center ${
                        isCompact ? "justify-center px-2" : "gap-2.5 px-2.5"
                      } py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-slate-100 dark:bg-[#182235] text-slate-900 dark:text-slate-50"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-[#182235]/60"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? "text-[#3B82F6] dark:text-blue-400"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile & Actions */}
        <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
          {isCompact && !isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="w-full flex items-center justify-center py-2 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          {!isCompact && (
            <button
              type="button"
              onClick={() => handleSelect("profile")}
              className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-slate-100 dark:hover:bg-[#182235] transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                {user?.fullName
                  ? user.fullName
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  : "U"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user?.fullName || "User"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.role?.replace(/_/g, " ") || "Member"}
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={isCompact ? "Sign out" : undefined}
            className={`w-full flex items-center ${
              isCompact ? "justify-center px-2" : "gap-2.5 px-2.5"
            } py-2 rounded-md text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCompact && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? "w-[68px]" : "w-[252px]"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
