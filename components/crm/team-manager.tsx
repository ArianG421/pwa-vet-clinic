"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Loader2, ShieldAlert, ShieldCheck, UserPlus } from "lucide-react";
import { PawLoader } from "@/components/paw-loader";
import {
  getTeam,
  inviteTeamMember,
  resetTeamMemberMfa,
  setTeamMemberDisabled,
  setTeamRole,
  type TeamMember,
} from "@/lib/server/actions/team";
import type { Role } from "@/lib/supabase/types";

const ROLES: Role[] = ["staff", "admin", "client"];

export function TeamManager() {
  const t = useTranslations("crm.team");
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteRole, setInviteRole] = useState<"staff" | "admin">("staff");
  const [inviting, setInviting] = useState(false);

  const apply = useCallback((result: Awaited<ReturnType<typeof getTeam>>) => {
    if (result.error !== null) setError(result.error);
    else setMembers(result.data);
  }, []);

  useEffect(() => {
    let active = true;
    getTeam().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  async function run(id: string, action: () => Promise<{ error: string | null }>, success?: string) {
    setBusyId(id);
    setError(null);
    setNotice(null);
    const { error: actionError } = await action();
    if (actionError) setError(actionError);
    else if (success) setNotice(success);
    apply(await getTeam());
    setBusyId(null);
  }

  const displayName = (m: TeamMember) => m.fullName || m.email || "—";

  function changeRole(member: TeamMember, role: Role) {
    if (role === member.role) return;
    if (!window.confirm(t("confirmRole", { name: displayName(member), role: t(`roles.${role}`) }))) return;
    run(member.id, () => setTeamRole({ userId: member.id, role }));
  }

  function toggleDisabled(member: TeamMember) {
    if (!member.disabled && !window.confirm(t("confirmDisable", { name: displayName(member) }))) return;
    run(member.id, () => setTeamMemberDisabled({ userId: member.id, disabled: !member.disabled }));
  }

  function resetMfa(member: TeamMember) {
    if (!window.confirm(t("confirmResetMfa", { name: displayName(member) }))) return;
    run(member.id, () => resetTeamMemberMfa({ userId: member.id }), t("mfaReset", { name: displayName(member) }));
  }

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setInviting(true);
    setError(null);
    setNotice(null);
    const result = await inviteTeamMember({ email, fullName, role: inviteRole });
    if (result.error !== null) setError(result.error);
    else {
      setNotice(result.data.invited ? t("invited", { email }) : t("promoted", { email, role: t(`roles.${inviteRole}`) }));
      setEmail("");
      setFullName("");
      apply(await getTeam());
    }
    setInviting(false);
  }

  const inputClass =
    "w-full rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-2xl font-semibold text-ink sm:text-3xl">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{t("intro")}</p>
      <p className="mt-2 max-w-2xl text-xs text-ink-muted">{t("adminNote")}</p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-brand-700">
          {notice}
        </p>
      )}

      {members === null ? (
        !error && <PawLoader />
      ) : members.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {members.map((m) => (
            <li key={m.id} className="rounded-2xl border border-black/5 bg-surface p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-ink">
                    {displayName(m)}
                    {m.isSelf && <span className="ml-2 text-xs text-ink-muted">({t("you")})</span>}
                  </p>
                  <p className="truncate text-sm text-ink-muted">{m.email}</p>
                  <p className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
                        m.mfaEnabled ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {m.mfaEnabled ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                      {t("mfa")}: {m.mfaEnabled ? t("mfaOn") : t("mfaOff")}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-medium ${
                        m.disabled ? "bg-red-50 text-red-700" : "bg-surface-muted text-ink"
                      }`}
                    >
                      {m.disabled ? t("disabled") : t("active")}
                    </span>
                  </p>
                </div>

                {!m.isSelf && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`role-${m.id}`}>
                      {t("role")}
                    </label>
                    <select
                      id={`role-${m.id}`}
                      value={m.role}
                      disabled={busyId === m.id}
                      onChange={(e) => changeRole(m, e.target.value as Role)}
                      className="rounded-full border border-black/10 bg-surface px-3 py-1.5 text-sm text-ink"
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {t(`roles.${role}`)}
                        </option>
                      ))}
                    </select>
                    {m.mfaEnabled && (
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => resetMfa(m)}
                        className="rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
                      >
                        {t("resetMfa")}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === m.id}
                      onClick={() => toggleDisabled(m)}
                      className={`rounded-full px-3 py-1.5 text-sm font-medium disabled:opacity-60 ${
                        m.disabled
                          ? "bg-brand-700 text-white hover:bg-brand-800"
                          : "border border-red-200 text-red-700 hover:bg-red-50"
                      }`}
                    >
                      {busyId === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : m.disabled ? t("enable") : t("disable")}
                    </button>
                  </div>
                )}
                {m.isSelf && <span className="text-sm text-ink-muted">{t(`roles.${m.role}`)}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-10 rounded-2xl border border-black/5 bg-surface p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <UserPlus className="h-5 w-5 text-brand-700" /> {t("inviteTitle")}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{t("inviteIntro")}</p>
        <form onSubmit={handleInvite} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <div>
            <label htmlFor="invite-name" className="text-sm font-medium text-ink">
              {t("name")}
            </label>
            <input
              id="invite-name"
              required
              maxLength={200}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="invite-email" className="text-sm font-medium text-ink">
              {t("email")}
            </label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="invite-role" className="text-sm font-medium text-ink">
              {t("role")}
            </label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "staff" | "admin")}
              className={`mt-1 ${inputClass}`}
            >
              <option value="staff">{t("roles.staff")}</option>
              <option value="admin">{t("roles.admin")}</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={inviting}
            className="flex items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {inviting && <Loader2 className="h-4 w-4 animate-spin" />}
            {inviting ? t("inviting") : t("invite")}
          </button>
        </form>
      </section>
    </div>
  );
}
