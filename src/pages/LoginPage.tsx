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
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  Globe,
} from "lucide-react";

interface LoginPageProps {
  onBack?: () => void;
  onPublicVerify?: () => void;
}

const DEMO_ACCOUNTS = [
  { username: "johndoe", label: "Document Owner", scope: "User documents & credentials" },
  { username: "issuer", label: "Issuer / Reviewer", scope: "Review & issue credentials" },
  { username: "admin", label: "Institution Admin", scope: "Reviewers, methods & keys" },
  { username: "superadmin", label: "Platform Admin", scope: "Global governance & institutions" },
  { username: "verifier", label: "Verifier Agent", scope: "Cryptographic verification desk" },
];

export function LoginPage({ onBack, onPublicVerify }: LoginPageProps) {
  const { login } = useAuth();
  const { showNotification } = useNotification();
  const [username, setUsername] = useState("superadmin");
  const [password, setPassword] = useState("password");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  const fillDemoAccount = (u: string) => {
    setUsername(u);
    setPassword("password");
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

          {/* Multi-Role Demo Account Selector */}
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-3">
              <KeyRound className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Multi-Role Workspace Accounts</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const selected = username === acc.username;
                return (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => fillDemoAccount(acc.username)}
                    className={`px-3 py-2 rounded-md border text-left transition-colors ${
                      selected
                        ? "border-[#3B82F6] bg-blue-50/50 dark:bg-blue-950/30"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#182235]/50 hover:bg-slate-100 dark:hover:bg-[#182235]"
                    }`}
                  >
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {acc.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {acc.scope}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
