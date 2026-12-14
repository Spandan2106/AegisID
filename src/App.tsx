import React, { useState, useEffect, useRef } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";
import { Navbar } from "./components/Navbar";
import { Sidebar, getNavItemsForRole } from "./components/Sidebar";
import { AiAssistantModal } from "./components/AiAssistantModal";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { UserVerificationRequestsPage } from "./pages/UserVerificationRequestsPage";
import { IssuerOverviewPage } from "./pages/IssuerOverviewPage";
import { IssuerQueuePage } from "./pages/IssuerQueuePage";
import { IssuerReviewWorkspace } from "./pages/IssuerReviewWorkspace";
import { InstitutionAdminPage } from "./pages/InstitutionAdminPage";
import { PlatformAdminPage } from "./pages/PlatformAdminPage";
import { PublicCredentialVerifyPage } from "./pages/PublicCredentialVerifyPage";
import { IdentityPage } from "./pages/IdentityPage";
import { CredentialsPage } from "./pages/CredentialsPage";
import { AssetsPage } from "./pages/AssetsPage";
import { VerificationPage } from "./pages/VerificationPage";
import { OrganizationsPage } from "./pages/OrganizationsPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { BlockchainPage } from "./pages/BlockchainPage";
import { AuditLogsPage } from "./pages/AuditLogsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { VerifyAssetPage } from "./pages/VerifyAssetPage";
import { getDefaultTabForRole } from "./utils/roleWorkspace";

const VALID_TABS = new Set([
  "dashboard",
  "user-requests",
  "issuer-overview",
  "issuer-queue",
  "issuer-review",
  "institution-overview",
  "institution-profile",
  "institution-reviewers",
  "platform-overview",
  "platform-institutions",
  "platform-monitoring",
  "identity",
  "credentials",
  "assets",
  "verify-asset",
  "verification",
  "public-verify",
  "organizations",
  "admin",
  "blockchain",
  "audit",
  "profile",
  "notifications",
]);

function isPublicVerifyPath(): boolean {
  const raw = window.location.pathname.replace(/^\/+|\/+$/g, "");
  return raw === "verify" || raw === "public-verify";
}

function resolveTabFromPath(): string {
  const raw = window.location.pathname.replace(/^\/+|\/+$/g, "");
  if (!raw) return "dashboard";
  if (raw === "verify") return "public-verify";
  return VALID_TABS.has(raw) ? raw : "dashboard";
}

function getQueryParam(key: string): string | null {
  try {
    return new URLSearchParams(window.location.search).get(key);
  } catch {
    return null;
  }
}

interface NavigateOptions {
  openUpload?: boolean;
  verifyAssetId?: string;
  credentialId?: string;
  reviewRequestId?: string;
}

function MainContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTabState] = useState<string>(resolveTabFromPath);
  const [pendingUploadOpen, setPendingUploadOpen] = useState(false);
  const [pendingVerifyAssetId, setPendingVerifyAssetId] = useState<string | null>(
    () => getQueryParam("assetId")
  );
  const [pendingPublicCredentialId, setPendingPublicCredentialId] = useState<string | null>(
    () => getQueryParam("id") || getQueryParam("credentialId")
  );
  const [activeReviewRequestId, setActiveReviewRequestId] = useState<string | null>(
    () => getQueryParam("requestId")
  );
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showPublicVerify, setShowPublicVerify] = useState<boolean>(isPublicVerifyPath);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("aegis_sidebar_collapsed") === "true";
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastUserKeyRef = useRef<string | null>(null);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("aegis_sidebar_collapsed", String(next));
      return next;
    });
  };

  const openPublicVerifyStandalone = () => {
    setShowLogin(false);
    setShowPublicVerify(true);
    if (window.location.pathname !== "/verify") {
      window.history.pushState({}, "", "/verify");
    }
  };

  const setActiveTab = (tab: string, options?: NavigateOptions) => {
    setActiveTabState(tab);
    setPendingUploadOpen(Boolean(options?.openUpload));

    if (options?.verifyAssetId) {
      setPendingVerifyAssetId(options.verifyAssetId);
      window.history.pushState(
        {},
        "",
        `/${tab}?assetId=${encodeURIComponent(options.verifyAssetId)}`
      );
      return;
    }
    setPendingVerifyAssetId(null);

    if (options?.credentialId) {
      setPendingPublicCredentialId(options.credentialId);
      const path = tab === "public-verify" ? "/verify" : `/${tab}`;
      window.history.pushState(
        {},
        "",
        `${path}?id=${encodeURIComponent(options.credentialId)}`
      );
      return;
    }
    if (tab !== "public-verify") {
      setPendingPublicCredentialId(null);
    }

    if (options?.reviewRequestId) {
      setActiveReviewRequestId(options.reviewRequestId);
      window.history.pushState(
        {},
        "",
        `/${tab}?requestId=${encodeURIComponent(options.reviewRequestId)}`
      );
      return;
    }

    const defaultTab = getDefaultTabForRole(user?.role);
    if (tab === defaultTab) {
      if (window.location.pathname !== "/" || window.location.search) {
        window.history.pushState({}, "", "/");
      }
    } else if (tab === "public-verify") {
      if (window.location.pathname !== "/verify") {
        window.history.pushState({}, "", "/verify");
      }
    } else if (window.location.pathname !== `/${tab}` || window.location.search) {
      window.history.pushState({}, "", `/${tab}`);
    }
  };

  // Route user to their role-specific workspace default on sign-in or role change
  useEffect(() => {
    if (!user) {
      lastUserKeyRef.current = null;
      return;
    }

    const userKey = `${user.id}:${user.role}`;
    if (lastUserKeyRef.current === userKey) return;
    lastUserKeyRef.current = userKey;

    const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, "");
    const credParam = getQueryParam("id") || getQueryParam("credentialId");

    // Preserve explicit credential verification deep links
    if ((rawPath === "verify" || rawPath === "public-verify") && credParam) {
      setPendingPublicCredentialId(credParam);
      setActiveTabState("public-verify");
      setShowPublicVerify(false);
      return;
    }

    const defaultTab = getDefaultTabForRole(user.role);
    const roleAllowedTabs = new Set(getNavItemsForRole(user.role).map((item) => item.id));
    roleAllowedTabs.add("issuer-review");
    roleAllowedTabs.add("verify-asset");
    roleAllowedTabs.add("public-verify");
    roleAllowedTabs.add("organizations");

    const requestedTab = resolveTabFromPath();
    if (!rawPath || !roleAllowedTabs.has(requestedTab)) {
      setActiveTabState(defaultTab);
      if (window.location.pathname !== "/") {
        window.history.replaceState({}, "", "/");
      }
    } else {
      setActiveTabState(requestedTab);
    }
    setShowPublicVerify(false);
  }, [user]);

  useEffect(() => {
    const onPopState = () => {
      if (!user) {
        setShowPublicVerify(isPublicVerifyPath());
      } else {
        setActiveTabState(resolveTabFromPath());
        setPendingVerifyAssetId(getQueryParam("assetId"));
        setPendingPublicCredentialId(getQueryParam("id") || getQueryParam("credentialId"));
        setActiveReviewRequestId(getQueryParam("requestId"));
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <div className="w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-[#3B82F6] animate-spin" />
        <span className="text-xs font-medium">Loading workspace...</span>
      </div>
    );
  }

  if (!user) {
    if (showPublicVerify) {
      return (
        <PublicCredentialVerifyPage
          initialCredentialId={pendingPublicCredentialId || undefined}
          onBack={() => {
            setShowPublicVerify(false);
            if (window.location.pathname !== "/") {
              window.history.pushState({}, "", "/");
            }
          }}
          onSignIn={() => {
            setShowPublicVerify(false);
            setShowLogin(true);
            if (window.location.pathname !== "/") {
              window.history.pushState({}, "", "/");
            }
          }}
        />
      );
    }

    return showLogin ? (
      <LoginPage
        onBack={() => setShowLogin(false)}
        onPublicVerify={openPublicVerifyStandalone}
      />
    ) : (
      <LandingPage
        onLogin={() => setShowLogin(true)}
        onPublicVerify={openPublicVerifyStandalone}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => setActiveTab(tab)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          activeTab={activeTab}
          onOpenAiModal={() => setIsAiModalOpen(true)}
          setActiveTab={(tab) => setActiveTab(tab)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-[1360px] mx-auto w-full">
            {/* Role A: Document Owner */}
            {activeTab === "dashboard" && (
              <DashboardPage onNavigate={(tab, opts) => setActiveTab(tab, opts)} />
            )}
            {activeTab === "user-requests" && (
              <UserVerificationRequestsPage
                onNavigate={(tab, opts) => setActiveTab(tab, opts)}
              />
            )}

            {/* Role B: Issuer / Reviewer */}
            {activeTab === "issuer-overview" && (
              <IssuerOverviewPage
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenReview={(reqId) =>
                  setActiveTab("issuer-review", { reviewRequestId: reqId })
                }
              />
            )}
            {activeTab === "issuer-queue" && (
              <IssuerQueuePage
                onOpenReview={(reqId) =>
                  setActiveTab("issuer-review", { reviewRequestId: reqId })
                }
              />
            )}
            {activeTab === "issuer-review" && (
              <IssuerReviewWorkspace
                requestId={activeReviewRequestId}
                onSelectRequest={(reqId) =>
                  setActiveTab("issuer-review", { reviewRequestId: reqId })
                }
                onBackToQueue={() => setActiveTab("issuer-queue")}
              />
            )}

            {/* Role C: Institution Admin */}
            {activeTab === "institution-overview" && (
              <InstitutionAdminPage
                mode="overview"
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === "institution-profile" && (
              <InstitutionAdminPage
                mode="profile"
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === "institution-reviewers" && (
              <InstitutionAdminPage
                mode="reviewers"
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {/* Role D: Platform Admin */}
            {activeTab === "platform-overview" && (
              <PlatformAdminPage
                mode="overview"
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenReview={(reqId) =>
                  setActiveTab("issuer-review", { reviewRequestId: reqId })
                }
              />
            )}
            {activeTab === "platform-institutions" && (
              <PlatformAdminPage
                mode="institutions"
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === "platform-monitoring" && (
              <PlatformAdminPage
                mode="monitoring"
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenReview={(reqId) =>
                  setActiveTab("issuer-review", { reviewRequestId: reqId })
                }
              />
            )}

            {/* Shared Registries, Public Verifier & Governance */}
            {activeTab === "public-verify" && (
              <PublicCredentialVerifyPage
                isEmbedded
                initialCredentialId={pendingPublicCredentialId || undefined}
              />
            )}
            {activeTab === "identity" && <IdentityPage />}
            {activeTab === "credentials" && (
              <CredentialsPage
                onOpenPublicVerify={(credId) =>
                  setActiveTab("public-verify", { credentialId: credId })
                }
              />
            )}
            {activeTab === "assets" && (
              <AssetsPage
                initialOpenUpload={pendingUploadOpen}
                onConsumeInitialUpload={() => setPendingUploadOpen(false)}
                onVerifyAsset={(assetId) =>
                  setActiveTab("verify-asset", { verifyAssetId: assetId })
                }
              />
            )}
            {activeTab === "verify-asset" && (
              <VerifyAssetPage initialAssetId={pendingVerifyAssetId || undefined} />
            )}
            {activeTab === "verification" && <VerificationPage />}
            {activeTab === "organizations" && <OrganizationsPage />}
            {activeTab === "admin" && <AdminUsersPage />}
            {activeTab === "blockchain" && <BlockchainPage />}
            {activeTab === "audit" && <AuditLogsPage />}
            {activeTab === "profile" && <ProfilePage />}
            {activeTab === "notifications" && <NotificationsPage />}
          </div>
        </main>
      </div>

      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <AuthProvider>
          <MainContent />
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}
