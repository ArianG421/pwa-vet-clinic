import { OffersManager } from "@/components/crm/offers-manager";

// The CRM layout has already checked staff role and MFA; every action
// behind this page checks again, and RLS enforces the same rule.
export default function CrmOffersPage() {
  return <OffersManager />;
}
