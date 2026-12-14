import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { format } from "date-fns";
import { History, Search, RefreshCw, X, Lock } from "lucide-react";
import {
  PageHeader,
  KpiCard,
  SectionCard,
  StatusIndicator,
  PaginationControls,
  TableSkeleton,
  EmptyState,
  ErrorState,
  formatCategoryLabel,
} from "../components/ui/EnterpriseUI";

function formatAssociatedEntity(entityType?: string, entityId?: number | string) {
  const type = (entityType || "").toUpperCase();
  const idStr = entityId !== undefined && entityId !== null ? String(entityId) : "";
  if (type === "DIGITAL_ASSET" || type === "ASSET") {
    return {
      refCode: idStr ? `REQ-DOC-${idStr}` : "Document",
      label: idStr ? `Document #${idStr}` : "Document",
    };
  }
  if (type === "IDENTITY") {
    return {
      refCode: idStr ? `REQ-ID-${idStr}` : "Identity",
      label: idStr ? `Identity #${idStr}` : "Identity",
    };
  }
  if (type === "CREDENTIAL" || type === "VERIFIABLE_CREDENTIAL") {
    return {
      refCode: idStr ? `CRED-${idStr}` : "Credential",
      label: "Digital Credential",
    };
  }
  if (type === "USER") {
    return {
      refCode: idStr ? `USR-${idStr}` : "User",
      label: "Account Record",
    };
  }
  if (type === "ORGANIZATION") {
    return {
      refCode: idStr ? `ORG-${idStr}` : "Organization",
      label: "Institution Record",
    };
  }
  return {
    refCode: idStr ? `${type || "REC"}-${idStr}` : formatCategoryLabel(entityType || "System"),
    label: formatCategoryLabel(entityType || "System"),
  };
}

export function AuditLogsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [usersByUsername, setUsersByUsername] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [resultFilter, setResultFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const [auditData, usersData] = await Promise.all([
        api.get("/audit"),
        api.get("/users").catch(() => []),
      ]);
      setLogs(Array.isArray(auditData) ? auditData : []);

      const roleMap: Record<string, string> = {};
      if (user?.username && user?.role) {
        roleMap[user.username.toLowerCase()] = user.role;
      }
      if (Array.isArray(usersData)) {
        for (const u of usersData) {
          if (u?.username && u?.role) {
            roleMap[String(u.username).toLowerCase()] = String(u.role);
          }
        }
      }
      setUsersByUsername(roleMap);
    } catch (e: any) {
      setError(e.message || "Unable to load immutable audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [user?.username, user?.role]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, startDate, endDate, actionFilter, roleFilter, resultFilter]);

  const enrichedLogs = useMemo(() => {
    return logs.map((l) => {
      const actorKey = String(l.username || "").toLowerCase();
      const resolvedRole =
        l.role ||
        usersByUsername[actorKey] ||
        (actorKey === "system" ? "SYSTEM" : actorKey === "anonymous" ? "PUBLIC" : "UNRESOLVED");
      const entity = formatAssociatedEntity(l.entityType, l.entityId);
      const eventId = `EVT-${String(l.id ?? 0).padStart(4, "0")}`;
      const auditRef = l.ipAddress
        ? `${l.ipAddress} · ${l.entityType || "SYS"}#${l.entityId ?? 0}`
        : `${l.entityType || "SYS"}#${l.entityId ?? 0}`;
      return {
        ...l,
        eventId,
        resolvedRole,
        entity,
        auditRef,
      };
    });
  }, [logs, usersByUsername]);

  const summary = useMemo(() => {
    const success = enrichedLogs.filter((l) => l.result === "SUCCESS").length;
    const failed = enrichedLogs.filter((l) => l.result === "FAILED").length;
    const actors = new Set(enrichedLogs.map((l) => l.username).filter(Boolean)).size;
    return { total: enrichedLogs.length, success, failed, actors };
  }, [enrichedLogs]);

  const availableRoles = useMemo(() => {
    const set = new Set<string>();
    enrichedLogs.forEach((l) => {
      if (l.resolvedRole && l.resolvedRole !== "UNRESOLVED") {
        set.add(l.resolvedRole.toUpperCase());
      }
    });
    return Array.from(set).sort();
  }, [enrichedLogs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedLogs.filter((l) => {
      if (actionFilter !== "ALL" && !(l.action || "").toUpperCase().includes(actionFilter)) {
        return false;
      }
      if (roleFilter !== "ALL" && (l.resolvedRole || "").toUpperCase() !== roleFilter) {
        return false;
      }
      if (resultFilter !== "ALL" && (l.result || "").toUpperCase() !== resultFilter) {
        return false;
      }
      if (startDate && l.timestamp) {
        if (new Date(l.timestamp) < new Date(startDate)) return false;
      }
      if (endDate && l.timestamp) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(l.timestamp) > end) return false;
      }
      if (q) {
        const hay = [
          l.eventId,
          String(l.id),
          l.username,
          l.resolvedRole,
          l.action,
          l.entityType,
          String(l.entityId),
          l.entity.refCode,
          l.entity.label,
          l.ipAddress,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedLogs, searchQuery, startDate, endDate, actionFilter, roleFilter, resultFilter]);

  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, currentPage, pageSize]);

  const hasFilters =
    Boolean(searchQuery) ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    actionFilter !== "ALL" ||
    roleFilter !== "ALL" ||
    resultFilter !== "ALL";

  const resetFilters = () => {
    setSearchQuery("");
    setStartDate("");
    setEndDate("");
    setActionFilter("ALL");
    setRoleFilter("ALL");
    setResultFilter("ALL");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit & Verification Logs"
        description="Read-only chronological trail of authentication, document submissions, issuer decisions, credential lifecycle actions, and governance events"
        actions={
          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Immutable Audit Trail Disclosure */}
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-xs text-slate-600 dark:text-slate-300">
        <Lock className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Immutable Read-Only Audit Trail:
          </span>{" "}
          Audit entries represent recorded historical events for compliance, dispute resolution, and
          issuer accountability. Entries cannot be edited or deleted from the client interface.
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadLogs} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Recorded Events" value={summary.total} loading={loading} />
        <KpiCard label="Successful Actions" value={summary.success} tone="success" loading={loading} />
        <KpiCard
          label="Failed / Flagged"
          value={summary.failed}
          tone={summary.failed > 0 ? "error" : "default"}
          loading={loading}
        />
        <KpiCard label="Distinct Actors" value={summary.actors} loading={loading} />
      </div>

      <SectionCard noPadding>
        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search event ID, actor, role, request ref, or IP..."
                className="w-full h-9 pl-8 pr-8 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                aria-label="Filter by action"
                className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              >
                <option value="ALL">All Actions</option>
                <option value="LOGIN">Authentication / Logins</option>
                <option value="CREATE">Submissions & Creations</option>
                <option value="VERIFY">Verifications</option>
                <option value="REJECT">Rejections</option>
                <option value="ISSUE">Credential Issuance</option>
                <option value="REVOKE">Revocations</option>
                <option value="SUSPEND">Suspensions</option>
                <option value="UPDATE">Updates</option>
                <option value="DELETE">Deletions</option>
                <option value="TRANSFER">Transfers</option>
              </select>

              {availableRoles.length > 0 && (
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  aria-label="Filter by actor role"
                  className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
                >
                  <option value="ALL">All Roles</option>
                  {availableRoles.map((r) => (
                    <option key={r} value={r}>
                      {formatCategoryLabel(r)}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={resultFilter}
                onChange={(e) => setResultFilter(e.target.value)}
                aria-label="Filter by result"
                className="h-9 px-2.5 text-xs bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              >
                <option value="ALL">All Results</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">Date range:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Start date"
                className="h-8 px-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="End date"
                className="h-8 px-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              />
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline ml-1"
                >
                  Clear filters
                </button>
              )}
            </div>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredLogs.length} {filteredLogs.length === 1 ? "event" : "events"}
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1220]/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">Event ID</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Associated Request / Entity</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-5 py-3 text-right">Audit Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {loading ? (
                <TableSkeleton rows={8} columns={8} />
              ) : paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={<History className="w-5 h-5" />}
                      title="No audit events match"
                      description="Adjust your search query, role, action, or date filters to inspect recorded audit logs."
                      action={
                        hasFilters ? (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            Reset Filters
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((l) => (
                  <tr
                    key={l.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#182235]/50 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {l.eventId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {l.username || "system"}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {l.resolvedRole === "UNRESOLVED" ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                          {formatCategoryLabel(l.resolvedRole)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#3B82F6] dark:text-blue-400 whitespace-nowrap">
                      {formatCategoryLabel(l.action)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200">
                        {l.entity.refCode}
                      </span>
                      <span className="ml-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {l.entity.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {l.timestamp ? format(new Date(l.timestamp), "yyyy-MM-dd HH:mm:ss") : "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusIndicator status={l.result || "SUCCESS"} />
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {l.auditRef}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredLogs.length > 0 && (
          <PaginationControls
            totalItems={filteredLogs.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 25, 50]}
          />
        )}
      </SectionCard>
    </div>
  );
}
