// Audit log: the actions we record and pure helpers shared by the server,
// the CRM log page and the unit tests.

export const AUDIT_ACTIONS = [
  "customer.view",
  "lead.status",
  "email.send",
  "note.add",
  "note.delete",
  "price.update",
  "offer.create",
  "offer.update",
  "offer.delete",
  "offer.image",
  "post.create",
  "post.update",
  "post.delete",
  "post.image",
  "team.invite",
  "team.role",
  "team.disable",
  "team.enable",
  "team.reset_mfa",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditTarget = { type: "profile" | "contact_message" | "pet" | "note" | "service" | "offer" | "post"; id: string };

// Only short, non-sensitive values are kept: numbers, booleans, short
// strings (status names, titles of public content). Anything else is
// dropped so a mistake in a caller can't leak note text or an e-mail body.
export type AuditDetails = Record<string, string | number | boolean | null>;

export function sanitizeDetails(details: Record<string, unknown> | undefined): AuditDetails {
  const out: AuditDetails = {};
  if (!details) return out;
  for (const [key, value] of Object.entries(details).slice(0, 12)) {
    if (!/^[a-zA-Z_]{1,40}$/.test(key)) continue;
    if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    else if (typeof value === "boolean" || value === null) out[key] = value;
    else if (typeof value === "string") out[key] = value.slice(0, 160);
  }
  return out;
}

export type AuditEntry = {
  id: number;
  created_at: string;
  actor_id: string | null;
  actor_email: string | null;
  action: AuditAction | string;
  target_type: string | null;
  target_id: string | null;
  details: AuditDetails;
};
