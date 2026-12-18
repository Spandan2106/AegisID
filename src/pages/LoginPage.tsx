import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { ThemeToggle } from "../components/ThemeToggle";
import {
  Shield,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  Globe,
  KeyRound,
} from "lucide-react";

const LOCAL_TEST_USERS = [
  { username: "local_platform_admin", label: "Platform Admin" },
  { username: "local_institution_admin", label: "Institution Admin" },
  { username: "local_issuer_reviewer", label: "Issuer / Reviewer" },
  { username: "local_document_owner", label: "Document Owner" },
  { username: "local_verifier_agent", label: "Verifier Agent" },
  { username: "superadmin", label: "Platform Admin" },
  { username: "admin", label: "Institution Admin" },
  { username: "issuer", label: "Issuer / Reviewer" },
  { username: "johndoe", label: "Document Owner" },
  { username: "verifier", label: "Verifier Agent" },
];

interface LoginPageProps {
  onBack?: () => void;
  onPublicVerify?: () => void;
}

export function LoginPage({ onBack, onPublicVerify }: LoginPageProps) {
  const { login } = useAuth();
  const { showNotification } = useNotification();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const showLocalTestUsers = import.meta.env.VITE_SHOW_LOCAL_TEST_ACCOUNTS === "true";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      showNotification(
        "success",
        "Authentication Successful",
        `Signed in as ${username}.`
      );
    } catch (err: any) {
      const message = err?.message || "Invalid username or password.";
      setError(message);
      showNotification("error", "Authentication Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const fillLocalTestUser = (testUsername: string) => {
    setUsername(testUsername);
    setPassword("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        <div className="flex items-center gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to overview</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-[#0B1220] dark:bg-[#3B82F6] flex items-center justify-center text-white">
                <Shield className="w-3.5 h-3.5" />
              </div>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                AegisID
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {onPublicVerify && (
            <button
              type="button"
              onClick={onPublicVerify}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Verify Public Credential</span>
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>

      {/* Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-md bg-[#0B1220] dark:bg-[#3B82F6] flex items-center justify-center text-white">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                AegisID
              </span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Sign in to your workspace
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Workspace navigation and controls automatically adapt to your authorized role.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex items-start gap-2 text-xs text-[#DC2626] dark:text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="Enter username"
                  className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter password"
                  className="w-full pl-9 pr-10 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#3B82F6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-[#3B82F6] hover:bg-blue-600 text-white rounded-md font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <span>{loading ? "Authenticating..." : "Sign In"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Sign in with an account provisioned in this AegisID backend.
          </p>
          {showLocalTestUsers && (
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                <KeyRound className="h-3.5 w-3.5 text-[#3B82F6]" /> Local test accounts
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LOCAL_TEST_USERS.map((account) => (
                  <button key={account.username} type="button" onClick={() => fillLocalTestUser(account.username)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-[#182235] dark:hover:bg-slate-800">
                    {account.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Select a role to fill its database username, then enter that account’s password.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
