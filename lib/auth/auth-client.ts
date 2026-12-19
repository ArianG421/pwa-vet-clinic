"use client";

// Browser side of app/api/auth/route.ts. Never throws: a network error or
// an unexpected response becomes { ok: false, code: "unknown" }, so the
// form can hide the loader and show a message instead of hanging.

import type { AuthErrorCode, AuthResult, MfaState } from "@/lib/server/actions/auth";

type Ops = {
  signIn: { input: { email: string; password: string; redirect?: string }; data: { next: string } };
  verifyCode: { input: { email: string; code: string; redirect?: string }; data: { next: string } };
  mfaState: { input: undefined; data: MfaState };
  startEnrollment: { input: undefined; data: { factorId: string; qrCode: string; secret: string } };
  verifyTotp: { input: { code: string; factorId?: string; redirect?: string }; data: { next: string } };
};

export async function callAuth<K extends keyof Ops>(op: K, input?: Ops[K]["input"]): Promise<AuthResult<Ops[K]["data"]>> {
  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input === undefined ? { op } : { op, input }),
      credentials: "same-origin",
      cache: "no-store",
    });
    const json = (await response.json()) as AuthResult<Ops[K]["data"]>;
    if (typeof json?.ok !== "boolean") throw new Error("bad response");
    return json;
  } catch {
    return { ok: false, code: "unknown" satisfies AuthErrorCode };
  }
}
