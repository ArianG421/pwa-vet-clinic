"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { PawLoader } from "@/components/paw-loader";
import { AUDIT_ACTIONS, type AuditEntry } from "@/lib/audit";
import { getAuditLog, type AuditFilter, type AuditPage } from "@/lib/server/actions/audit";

const inputClass =
  "w-full rounded-2xl border border-black/10 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

type Filter = { action: string; actorId: string };

// Admin-only view of who did what in the CRM. Read-only: the table is
// append-only in the database too.
export function AuditLog() {
  const t = useTranslations("crm.audit");
  const locale = useLocale();
  const [filter, setFilter] = useState<Filter>({ action: "", actorId: "" });
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [meta, setMeta] = useState<Pick<AuditPage, "actors" | "targetNames" | "hasMore">>({
    actors: [],
    targetNames: {},
    hasMore: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const apply = useCallback((result: Awaited<ReturnType<typeof getAuditLog>>, append: boolean) => {
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setError(null);
    const page = result.data;
    setEntries((prev) => (append && prev ? [...prev, ...page.entries] : page.entries));
    setMeta((prev) => ({
      actors: page.actors,
      targetNames: append ? { ...prev.targetNames, ...page.targetNames } : page.targetNames,
      hasMore: page.hasMore,
    }));
  }, []);

  const fetchPage = (f: Filter, before: number | null) =>
    getAuditLog({ action: f.action as AuditFilter["action"], actorId: f.actorId, before });

  useEffect(() => {
    let active = true;
    getAuditLog({ action: filter.action as AuditFilter["action"], actorId: filter.actorId, before: null }).then(
      (result) => {
        if (active) apply(result, false);
      },
    );
    return () => {
      active = false;
    };
  }, [filter, apply]);

  async function loadMore() {
    if (!entries?.length) return;
    setLoadingMore(true);
    apply(await fetchPage(filter, entries[entries.length - 1].id), true);
    setLoadingMore(false);
  }

  // A new filter starts from an empty list (shows the loader again).
  function changeFilter(next: Partial<Filter>) {
    setEntries(null);
    setFilter((f) => ({ ...f, ...next }));
  }

  const dateFormat = new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const actorName = (e: AuditEntry) =>
    meta.actors.find((a) => a.id === e.actor_id)?.name ?? e.actor_email ?? t("unknownActor");
  const actionLabel = (action: string) =>
    (AUDIT_ACTIONS as readonly string[]).includes(action) ? t(`actions.${action.replace(".", "_")}`) : action;

  function describe(e: AuditEntry): string {
    const parts: string[] = [];
    if (e.target_type === "profile" && e.target_id) parts.push(meta.targetNames[e.target_id] ?? t("deletedCustomer"));
    for (const [key, value] of Object.entries(e.details ?? {})) {
      if (value === null || value === "") continue;
      parts.push(`${key}: ${String(value)}`);
    }
    return parts.join(" · ");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="heading-lg">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{t("intro")}</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">
          {t("filterAction")}
          <select
            className={`mt-1 ${inputClass}`}
            value={filter.action}
            onChange={(e) => changeFilter({ action: e.target.value })}
          >
            <option value="">{t("all")}</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {actionLabel(a)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink">
          {t("filterActor")}
          <select
            className={`mt-1 ${inputClass}`}
            value={filter.actorId}
            onChange={(e) => changeFilter({ actorId: e.target.value })}
          >
            <option value="">{t("all")}</option>
            {meta.actors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {entries === null ? (
        !error && <PawLoader />
      ) : entries.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-black/5 overflow-hidden rounded-3xl bg-surface shadow-sm">
            {entries.map((e) => (
              <li key={e.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[11rem_1fr]">
                <time dateTime={e.created_at} className="text-ink-muted">
                  {dateFormat.format(new Date(e.created_at))}
                </time>
                <div className="min-w-0">
                  <p className="text-ink">
                    <span className="font-semibold">{actorName(e)}</span> — {actionLabel(e.action)}
                  </p>
                  {describe(e) && (
                    <p className="mt-0.5 text-ink-muted [overflow-wrap:anywhere]">{describe(e)}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {meta.hasMore && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-black/10 bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-beige disabled:opacity-60"
            >
              {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("loadMore")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
