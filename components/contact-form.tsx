"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Loader2, CheckCircle2 } from "lucide-react";

type Status = "idle" | "submitting" | "success" | "error";

export function ContactForm() {
  const t = useTranslations("contact.form");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!name || !email || !message) {
      setError(t("errorFillAll"));
      return;
    }

    setStatus("submitting");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
      setError(t("errorGeneric"));
    }
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-8 text-center">
        <CheckCircle2 className="h-8 w-8 text-brand-600" />
        <p className="font-semibold text-ink">{t("successTitle")}</p>
        <p className="text-sm text-ink-muted">{t("successBody")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="name" className="font-heading text-sm font-bold text-ink">{t("name")}</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          className="mt-2 w-full rounded-full border border-black/10 bg-white px-5 py-3 text-ink outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-100"
        />
      </div>
      <div>
        <label htmlFor="email" className="font-heading text-sm font-bold text-ink">{t("email")}</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="mt-2 w-full rounded-full border border-black/10 bg-white px-5 py-3 text-ink outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-100"
        />
      </div>
      <div>
        <label htmlFor="message" className="font-heading text-sm font-bold text-ink">{t("message")}</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          className="mt-2 w-full rounded-3xl border border-black/10 bg-white px-5 py-3 text-ink outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-100"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={status === "submitting"}
        className="btn btn-primary disabled:opacity-60"
      >
        {status === "submitting" && <Loader2 className="h-4 w-4 animate-spin" />}
        {t("send")}
      </button>
    </form>
  );
}
