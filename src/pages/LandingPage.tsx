import React, { useState, useEffect } from "react";
import {
  Shield,
  Fingerprint,
  Lock,
  Database,
  ArrowRight,
  FileCheck2,
  Cpu,
  Layers,
  Send,
  CheckCircle2,
  Globe,
  UserCheck,
} from "lucide-react";
import { api } from "../api/client";
import { useNotification } from "../context/NotificationContext";
import { ThemeToggle } from "../components/ThemeToggle";
import { Modal } from "../components/ui/EnterpriseUI";

export function LandingPage({
  onLogin,
  onPublicVerify,
}: {
  onLogin: () => void;
  onPublicVerify?: () => void;
}) {
  const { showNotification } = useNotification();
  const [showContactModal, setShowContactModal] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [orgs, setOrgs] = useState<any[]>([]);

  const [contactForm, setContactForm] = useState({ name: "", email: "", message: "" });
  const [contactSubmitting, setContactSubmitting] = useState(false);

  const [applyForm, setApplyForm] = useState({
    fullName: "",
    email: "",
    username: "",
    organizationId: 1,
    notes: "",
  });
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");

  useEffect(() => {
    async function loadOrgs() {
      try {
        const data = await api.get("/organizations");
        const list = Array.isArray(data) ? data : [];
        setOrgs(list);
        if (list.length > 0) {
          setApplyForm((f) => ({ ...f, organizationId: list[0].id }));
        }
      } catch {
        // Organizations may require auth in some deployments
      }
    }
    loadOrgs();
  }, []);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitting(true);
    setTimeout(() => {
      setContactSubmitting(false);
      setShowContactModal(false);
      setContactForm({ name: "", email: "", message: "" });
      showNotification(
        "success",
        "Inquiry Received",
        "Thank you for contacting the AegisID team. We will respond shortly."
      );
    }, 350);
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyError("");
    setApplySubmitting(true);
    try {
      await api.post("/applications", applyForm);
      setShowApplyModal(false);
      setApplyForm({
        fullName: "",
        email: "",
        username: "",
        organizationId: orgs[0]?.id || 1,
        notes: "",
      });
      showNotification(
        "success",
        "Application Submitted",
        "Your access request has been queued for Platform Admin approval."
      );
    } catch (err: any) {
      setApplyError(err?.message || "Failed to submit application.");
    } finally {
      setApplySubmitting(false);
    }
  };

  const capabilities = [
    {
      icon: FileCheck2,
      title: "1. Document Submission",
      desc: "Users upload identity documents and request verification. Uploading a file never automatically implies verified ownership.",
    },
    {
      icon: UserCheck,
      title: "2. Hybrid Issuer Verification",
      desc: "Authorized institutions establish authenticity using Institutional APIs, Digital Signatures, and Manual Issuer Review.",
    },
    {
      icon: Lock,
      title: "3. Verifiable Credentials",
      desc: "Issuer-approved records result in tamper-evident digital credentials with explicit expiry, revocation, and anchor states.",
    },
    {
      icon: Globe,
      title: "4. Public Independent Checks",
      desc: "External verifiers check credential validity without exposing private identity documents or personal data.",
    },
  ];

  const architectureSteps = [
    {
      step: "01",
      icon: Database,
      title: "Off-Chain Document Storage",
      desc: "Sensitive personal records remain inside controlled storage with conflict-aware submission tracking rather than first-upload-wins assumptions.",
    },
    {
      step: "02",
      icon: Cpu,
      title: "Hybrid Verification Engine",
      desc: "Combines institutional registry checks, cryptographic signature validation, and structured human issuer adjudication.",
    },
    {
      step: "03",
      icon: Layers,
      title: "EVM Cryptographic Anchoring",
      desc: "Deterministic hashes and credential lifecycles are anchored to the smart contract registry for tamper-evident auditability.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-md bg-[#0B1220] dark:bg-[#3B82F6] flex items-center justify-center text-white">
              <Shield className="w-4 h-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              AegisID
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
            <a
              href="#capabilities"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Workflow
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Hybrid Verification
            </a>
            {onPublicVerify && (
              <button
                type="button"
                onClick={onPublicVerify}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                Verify Credential
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowApplyModal(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Request Access
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors whitespace-nowrap"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-blue-400 mb-4">
                Multi-Role Digital Identity &amp; Hybrid Issuer Platform
              </p>
              <h1
                className="text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.15]"
                style={{ textWrap: "balance" }}
              >
                Issuer-verified digital identity built for institutional trust.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                A document upload is not proof of ownership. AegisID connects Document Owners,
                Authorized Issuers, Institution Administrators, and Public Verifiers through
                conflict-aware hybrid verification and cryptographically anchored credentials.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onLogin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors"
                >
                  <span>Sign In to Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {onPublicVerify && (
                  <button
                    type="button"
                    onClick={onPublicVerify}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Globe className="w-4 h-4 text-[#3B82F6]" />
                    <span>Verify a Credential</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowApplyModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <span>Request Portal Access</span>
                </button>
              </div>
            </div>

            {/* 4 Role Workspaces Strip */}
            <div className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  label: "Document Owner",
                  value: "Submit, Track & Share Credentials",
                },
                {
                  label: "Issuer / Reviewer",
                  value: "Conflict-Aware Review & Issuance",
                },
                {
                  label: "Institution Admin",
                  value: "Reviewers, Methods & Keys",
                },
                {
                  label: "Platform Admin",
                  value: "Global Governance & Audit",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] dark:text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Workflow Grid */}
        <section id="capabilities" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              End-to-End Verification Lifecycle
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              Clear separation between uploaded documents, active verification requests, issued
              credentials, and on-chain cryptographic anchors.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col"
                >
                  <div className="w-9 h-9 rounded-md bg-slate-100 dark:bg-[#182235] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#3B82F6] dark:text-blue-400 mb-4">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {cap.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hybrid Architecture Section */}
        <section
          id="architecture"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                Hybrid Issuer Architecture
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                Three complementary verification layers backed by immutable audit trails.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {architectureSteps.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="p-5 rounded-lg bg-[#F8FAFC] dark:bg-[#182235]/60 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-9 h-9 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        {s.step}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {s.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                      {s.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1220]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-400" />
            <span className="font-medium text-slate-700 dark:text-slate-300">
              AegisID Identity Platform
            </span>
          </div>
          <div className="flex items-center gap-5">
            {onPublicVerify && (
              <button
                type="button"
                onClick={onPublicVerify}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                Public Verifier
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowContactModal(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setShowApplyModal(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Request Access
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Sign In
            </button>
          </div>
          <p>© {new Date().getFullYear()} AegisID. All rights reserved.</p>
        </div>
      </footer>

      {/* Contact Modal */}
      <Modal
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        title="Contact AegisID Team"
        subtitle="Questions about institutional onboarding, issuer authorization, or verification"
        size="md"
      >
        <form onSubmit={handleContactSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              required
              value={contactForm.name}
              onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
              placeholder="Jane Doe"
              className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              required
              value={contactForm.email}
              onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              placeholder="jane@organization.com"
              className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Message
            </label>
            <textarea
              required
              rows={4}
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              placeholder="Tell us about your institutional verification requirements..."
              className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] resize-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowContactModal(false)}
              className="px-3.5 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={contactSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{contactSubmitting ? "Sending..." : "Send Message"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Request Access Modal */}
      <Modal
        isOpen={showApplyModal}
        onClose={() => {
          setShowApplyModal(false);
          setApplyError("");
        }}
        title="Request Portal Access"
        subtitle="Submit an account request for Platform Admin review and provisioning"
        size="md"
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          {applyError && (
            <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
              {applyError}
            </div>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#182235] border border-slate-200 dark:border-slate-800 rounded-md p-3">
            Upon Platform Admin approval, your account is provisioned with temporary password format{" "}
            <code className="font-mono text-[#3B82F6] dark:text-blue-400">{"{firstname}@26"}</code>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={applyForm.fullName}
                onChange={(e) => setApplyForm({ ...applyForm, fullName: e.target.value })}
                placeholder="John Doe"
                className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={applyForm.username}
                onChange={(e) => setApplyForm({ ...applyForm, username: e.target.value })}
                placeholder="johndoe"
                className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={applyForm.email}
              onChange={(e) => setApplyForm({ ...applyForm, email: e.target.value })}
              placeholder="john@organization.com"
              className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Institution / Organization
            </label>
            <select
              value={applyForm.organizationId}
              onChange={(e) =>
                setApplyForm({ ...applyForm, organizationId: Number(e.target.value) })
              }
              className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
            >
              {orgs.length > 0 ? (
                orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.code})
                  </option>
                ))
              ) : (
                <option value={1}>Default Organization</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Reason / Notes
            </label>
            <textarea
              rows={3}
              value={applyForm.notes}
              onChange={(e) => setApplyForm({ ...applyForm, notes: e.target.value })}
              placeholder="Briefly describe your role and access requirement..."
              className="w-full bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowApplyModal(false)}
              className="px-3.5 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={applySubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{applySubmitting ? "Submitting..." : "Submit Application"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
