"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, StickyNote, Trash2 } from "lucide-react";
import { PawLoader } from "@/components/paw-loader";
import { addCustomerNote, deleteCustomerNote, getCustomerNotes, type CrmNote } from "@/lib/server/actions/notes";
import type { Pet } from "@/lib/supabase/types";

function formatWhen(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(new Date(iso));
}

// Staff notes about a customer and their pets, newest first. Notes can be
// added and (by the author or an admin) deleted, never edited.
export function CustomerNotes({ ownerId, pets }: { ownerId: string; pets: Pet[] }) {
  const t = useTranslations("crm.notes");
  const locale = useLocale();
  const [notes, setNotes] = useState<CrmNote[] | null>(null);
  const [text, setText] = useState("");
  const [petId, setPetId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await getCustomerNotes(ownerId);
    if (result.error !== null) setError(result.error);
    else setNotes(result.data);
  }, [ownerId]);

  useEffect(() => {
    let active = true;
    getCustomerNotes(ownerId).then((result) => {
      if (!active) return;
      if (result.error !== null) setError(result.error);
      else setNotes(result.data);
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    const result = await addCustomerNote({ ownerId, petId: petId || null, note: text });
    if (result.error !== null) setError(result.error);
    else {
      setText("");
      await load();
    }
    setBusy(false);
  }

  async function handleDelete(note: CrmNote) {
    if (!window.confirm(t("confirmDelete"))) return;
    setBusy(true);
    setError(null);
    const result = await deleteCustomerNote(note.id);
    if (result.error !== null) setError(result.error);
    else await load();
    setBusy(false);
  }

  const petName = (id: string | null) => pets.find((p) => p.id === id)?.name;

  return (
    <section className="mt-6 border-t border-black/5 pt-5" aria-labelledby="customer-notes-heading">
      <h3 id="customer-notes-heading" className="flex items-center gap-2 text-sm font-semibold text-ink">
        <StickyNote className="h-4 w-4 text-brand-700" aria-hidden /> {t("title")}
      </h3>
      <p className="mt-1 text-xs text-ink-muted">{t("hint")}</p>

      <form onSubmit={handleAdd} className="mt-3 space-y-2">
        <label className="sr-only" htmlFor="new-note">
          {t("newNote")}
        </label>
        <textarea
          id="new-note"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4000}
          placeholder={t("placeholder")}
          className="min-h-20 w-full rounded-2xl border border-black/10 bg-surface px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          {pets.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-ink-muted">
              {t("about")}
              <select
                value={petId}
                onChange={(e) => setPetId(e.target.value)}
                className="rounded-full border border-black/10 bg-surface px-3 py-1.5 text-xs text-ink"
              >
                <option value="">{t("wholeCustomer")}</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-4 py-1.5 font-heading text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {t("add")}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}

      {notes === null ? (
        !error && (
          <div className="mt-3">
            <PawLoader size="sm" label="" />
          </div>
        )
      ) : notes.length === 0 ? (
        <p className="mt-3 text-xs text-ink-muted">{t("empty")}</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-2xl bg-surface-muted p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-ink-muted">
                  <span className="font-semibold text-ink">{note.authorName ?? t("formerStaff")}</span> ·{" "}
                  <time dateTime={note.createdAt}>{formatWhen(note.createdAt, locale)}</time>
                  {note.petId && petName(note.petId) && (
                    <span className="ml-1.5 rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-800">
                      {petName(note.petId)}
                    </span>
                  )}
                </p>
                {note.canDelete && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(note)}
                    aria-label={t("delete")}
                    className="rounded-full p-1 text-ink-muted hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-ink">{note.note}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
