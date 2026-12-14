import React, { useEffect, useState } from "react";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Ban,
  Clock,
  Search,
  ArrowLeft,
  Lock,
  Building2,
  CheckCircle2,
  XCircle,
  Calendar,
} from "lucide-react";
import { format } from "date-fns";
import { api } from "../api/client";
import { ThemeToggle } from "../components/ThemeToggle";
import { CopyButton, formatCategoryLabel, formatHash } from "../components/ui/EnterpriseUI";

interface PublicCredentialVerifyPageProps {
  initialCredentialId?: string;
  onBack?: () => void;
  onSignIn?: () => void;
  isEmbedded?: boolean;
}

export function PublicCredentialVerifyPage({
  initialCredentialId,
  onBack,
  onSignIn,
  isEmbedded = false,
}: PublicCredentialVerifyPageProps) {
  const [credentialInput, setCredentialInput] = useState(initialCredentialId || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verification, setVerification] = useState<any | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [institutionName, setInstitutionName] = useState<string>("Authorized AegisID Issuer");

  const runVerification = async (targetId: string) => {
    const clean = targetId.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setVerification(null);

    try {
      const [res, orgs] = await Promise.all([
        api.get(`/verification/credential/${encodeURIComponent(clean)}`),
        api.get("/organizations").catch(() => []),
      ]);

      setVerification(res);
      setCheckedAt(new Date().toISOString());

      // Resolve public institution name safely without exposing personal user info
      const orgList = Array.isArray(orgs) ? orgs : [];
      const issuerId = res?.record?.issuerId;
      if (orgList.length > 0) {
        const matchedOrg =
          orgList.find((o: any) => o.id === 2) ||
          orgList.find((o: any) => o.id === issuerId) ||
          orgList[0];
        if (matchedOrg?.name) {
          setInstitutionName(`${matchedOrg.name}${matchedOrg.code ? ` (${matchedOrg.code})` : ""}`);
        }
      }
    } catch (err: any) {
      setError(err?.message || "No verifiable credential matched that ID or cryptographic hash.");
      setCheckedAt(new Date().toISOString());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const fromQuery = initialCredentialId || urlParams.get("id") || urlParams.get("credentialId");
    if (fromQuery) {
      setCredentialInput(fromQuery);
      runVerification(fromQuery);
    }
  }, [initialCredentialId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(credentialInput);
  };

  // Strict validity evaluation: REVOKED or EXPIRED credentials are NEVER presented as valid
  const record = verification?.record;
  const rawStatus = (record?.status || verification?.status || "").toUpperCase();
  const isExpired =
    rawStatus === "EXPIRED" ||
    (record?.expiresAt ? new Date(record.expiresAt).getTime() < Date.now() : false);
  const isRevoked = rawStatus === "REVOKED";
  const isCryptographicallyValid =
    Boolean(verification?.valid) &&
    Boolean(verification?.hashMatched) &&
    !isRevoked &&
    !isExpired;

  const content = (
    <div className={isEmbedded ? "space-y-6 pb-8" : "max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6"}>
      {/* Intro Heading */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-blue-400">
          Public Credential Verification
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
          Verify an AegisID Digital Credential
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
          Enter a Credential ID or SHA-256 credential hash to independently verify issuance,
          expiry, revocation status, and on-chain cryptographic anchoring.
        </p>
      </div>

      {/* Lookup Card */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Credential ID or Cryptographic Hash
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={credentialInput}
                onChange={(e) => setCredentialInput(e.target.value)}
                placeholder="e.g. 1 or 0xb2c3d4e5..."
                className="w-full h-10 pl-9 pr-3 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-10 px-5 rounded-md bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? "Checking..." : "Verify Credential"}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Sample active credential ID for testing: <button type="button" onClick={() => { setCredentialInput("1"); runVerification("1"); }} className="font-mono text-[#3B82F6] dark:text-blue-400 hover:underline">1</button>
          </p>
        </form>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-lg bg-red-50/80 dark:bg-red-950/25 border border-red-200 dark:border-red-900/60 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-red-900 dark:text-red-200">
              Credential Not Verified
            </h2>
            <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">{error}</p>
            {checkedAt && (
              <p className="text-[11px] text-red-600/80 dark:text-red-400/80 mt-1.5 tabular-nums">
                Checked at {format(new Date(checkedAt), "MMM d, yyyy HH:mm:ss")}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Public Verification Result (Strict Public Disclosure Only) */}
      {verification && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {/* Status Banner */}
          <div
            className={`px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isCryptographicallyValid
                ? "bg-emerald-50/70 dark:bg-emerald-950/20"
                : "bg-red-50/70 dark:bg-red-950/20"
            }`}
          >
            <div className="flex items-start gap-3">
              {isCryptographicallyValid ? (
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : isRevoked ? (
                <Ban className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5" />
              ) : isExpired ? (
                <Clock className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5" />
              )}
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {isCryptographicallyValid
                    ? "Valid Digital Credential"
                    : isRevoked
                    ? "Invalid — Credential Revoked by Issuer"
                    : isExpired
                    ? "Invalid — Credential Expired"
                    : "Verification Failed"}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {isCryptographicallyValid
                    ? "This credential is active, unrevoked, within its validity window, and cryptographically anchored."
                    : isRevoked
                    ? "This credential has been revoked by its issuing authority and must not be accepted as valid."
                    : "This credential did not pass active validity checks."}
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-semibold uppercase tracking-wider shrink-0 ${
                isCryptographicallyValid
                  ? "text-[#16A34A] dark:text-emerald-400"
                  : "text-[#DC2626] dark:text-red-400"
              }`}
            >
              {isCryptographicallyValid ? "VALID" : isRevoked ? "REVOKED" : isExpired ? "EXPIRED" : "INVALID"}
            </span>
          </div>

          {/* Publicly Disclosable Attributes Only */}
          <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Issuing Institution</span>
              </dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                {institutionName}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Credential Type</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                {formatCategoryLabel(record?.credentialType)}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Credential Reference</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                CRED-{record?.id ?? credentialInput}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Issuance Status &amp; Date</span>
              </dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums text-right">
                Issued{" "}
                {record?.issuedAt ? format(new Date(record.issuedAt), "MMM d, yyyy") : "—"}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Expiry Status</dt>
              <dd
                className={`font-medium tabular-nums text-right ${
                  isExpired
                    ? "text-[#DC2626] dark:text-red-400"
                    : "text-slate-900 dark:text-slate-100"
                }`}
              >
                {isExpired ? "Expired" : "Within Validity Window"}
                {record?.expiresAt
                  ? ` (${format(new Date(record.expiresAt), "MMM d, yyyy")})`
                  : ""}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Revocation Status</dt>
              <dd
                className={`font-medium text-right ${
                  isRevoked
                    ? "text-[#DC2626] dark:text-red-400"
                    : "text-[#16A34A] dark:text-emerald-400"
                }`}
              >
                {isRevoked ? "Revoked" : "Not Revoked"}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Blockchain Anchor Proof</dt>
              <dd className="flex items-center gap-1.5">
                <span className="font-mono text-[#3B82F6] dark:text-blue-400">
                  {formatHash(verification.transactionHash || record?.blockchainTxHash, 10, 8)}
                </span>
                {(verification.transactionHash || record?.blockchainTxHash) && (
                  <CopyButton text={verification.transactionHash || record?.blockchainTxHash} />
                )}
              </dd>
            </div>

            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Verification Timestamp</dt>
              <dd className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                {checkedAt ? format(new Date(checkedAt), "MMM d, yyyy HH:mm:ss") : "—"}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Privacy & Scope Disclosure */}
      <div className="p-4 rounded-lg bg-slate-100/70 dark:bg-[#182235]/50 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
        <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-800 dark:text-slate-200">Selective Public Disclosure:</strong>{" "}
          This verification portal displays only issuer-authorized credential status metadata.
          Private identity documents, personal addresses, applicant PII, and internal issuer review
          notes are strictly withheld from public queries.
        </p>
      </div>
    </div>
  );

  if (isEmbedded) {
    return content;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="h-16 px-4 sm:px-6 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-[#0B1220] dark:bg-[#3B82F6] flex items-center justify-center text-white">
              <Shield className="w-3.5 h-3.5" />
            </div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              AegisID Public Verifier
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          {onSignIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="flex-1">{content}</main>
    </div>
  );
}
