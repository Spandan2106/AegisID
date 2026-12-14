import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { useTheme } from "../context/ThemeContext";
import {
  User,
  Mail,
  Shield,
  KeyRound,
  Save,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Check,
} from "lucide-react";
import { api } from "../api/client";
import { PageHeader, SectionCard, StatusIndicator } from "../components/ui/EnterpriseUI";

export function ProfilePage() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const { theme, setTheme } = useTheme();

  const [detailsForm, setDetailsForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    username: user?.username || "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [savingDetails, setSavingDetails] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (user) {
      setDetailsForm({
        fullName: user.fullName || "",
        email: user.email || "",
        username: user.username || "",
      });
    }
  }, [user]);

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingDetails(true);
    try {
      await api.put(`/users/${user.id}`, {
        fullName: detailsForm.fullName,
        email: detailsForm.email,
        username: detailsForm.username,
      });
      showNotification(
        "success",
        "Profile Updated",
        "Your personal details have been saved successfully."
      );
    } catch (e: any) {
      showNotification(
        "error",
        "Update Failed",
        e.message || "Failed to update profile details."
      );
    } finally {
      setSavingDetails(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    if (passwordForm.newPassword.length < 6) {
      showNotification(
        "error",
        "Password Too Short",
        "New password must be at least 6 characters."
      );
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showNotification(
        "error",
        "Password Mismatch",
        "New password and confirmation do not match."
      );
      return;
    }

    setSavingPassword(true);
    try {
      await api.put(`/users/${user.id}`, { password: passwordForm.newPassword });
      showNotification(
        "success",
        "Password Updated",
        "Your account password has been updated securely."
      );
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (e: any) {
      showNotification(
        "error",
        "Update Failed",
        e.message || "Failed to update password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = (user?.fullName || user?.username || "AU")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Settings & Account"
        description="Manage your personal profile, interface appearance, and account password"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Account Summary & Appearance */}
        <div className="lg:col-span-4 space-y-6">
          <SectionCard title="Account Overview">
            <div className="flex items-center gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div className="w-14 h-14 rounded-lg bg-[#0B1220] dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-base font-semibold text-white shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {user?.fullName || user?.username || "Authenticated User"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {user?.email || "No email on file"}
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Username</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  {user?.username || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Assigned Role</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 uppercase">
                  {user?.role || "USER"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Account ID</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  #{user?.id ?? "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Session Status</dt>
                <dd>
                  <StatusIndicator status="ACTIVE" label="Authenticated" />
                </dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard
            title="Appearance"
            subtitle="Choose how AegisID renders across this browser"
          >
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  theme === "light"
                    ? "border-[#3B82F6] bg-blue-50/50 dark:bg-blue-950/30"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#182235]"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Sun className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                  {theme === "light" && <Check className="w-3.5 h-3.5 text-[#3B82F6]" />}
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Light Mode
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  High-clarity daylight
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  theme === "dark"
                    ? "border-[#3B82F6] bg-blue-50/50 dark:bg-blue-950/30"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#182235]"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Moon className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                  {theme === "dark" && <Check className="w-3.5 h-3.5 text-[#3B82F6]" />}
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Dark Mode
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Deep navy workspace
                </p>
              </button>
            </div>
          </SectionCard>
        </div>

        {/* Right Column: Forms */}
        <div className="lg:col-span-8 space-y-6">
          <SectionCard
            title="Personal Details"
            subtitle="Update your name, username, and primary contact email"
          >
            <form onSubmit={handleDetailsSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={detailsForm.fullName}
                      onChange={(e) =>
                        setDetailsForm({ ...detailsForm, fullName: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={detailsForm.username}
                      onChange={(e) =>
                        setDetailsForm({ ...detailsForm, username: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={detailsForm.email}
                      onChange={(e) =>
                        setDetailsForm({ ...detailsForm, email: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="submit"
                  disabled={savingDetails}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingDetails ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            title="Change Password"
            subtitle="Rotate your account password to maintain strong credential hygiene"
          >
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showCurrent ? "text" : "password"}
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    }
                    className="w-full pl-9 pr-10 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    aria-label={showCurrent ? "Hide current password" : "Show current password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    tabIndex={-1}
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showNew ? "text" : "password"}
                      required
                      minLength={6}
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      className="w-full pl-9 pr-10 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      aria-label={showNew ? "Hide new password" : "Show new password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      tabIndex={-1}
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      minLength={6}
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                      }
                      className="w-full pl-9 pr-10 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirm ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[#0B1220] dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 transition-colors disabled:opacity-50"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{savingPassword ? "Updating..." : "Update Password"}</span>
                </button>
              </div>
            </form>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
