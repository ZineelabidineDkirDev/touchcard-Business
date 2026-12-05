/** Statuts admin affichés (maquette Admin) dérivés du statut de la demande et du paiement. */
export type AdminStatusKey = "new" | "pay" | "paid" | "live" | "fix" | "no";

export type AdminStatusSource = {
  status: string;
  payment_status?: string | null;
  client_access_enabled?: boolean | null;
};

export const CARD_PRICES: Record<string, number> = { contact: 149, "google-review": 199, "e-business": 399, service: 499 };
export const CARD_LABELS: Record<string, string> = { contact: "E-Contact", "google-review": "Avis Google", "e-business": "E-Business", service: "Personnalisée" };

export function adminStatusKey(p: AdminStatusSource): AdminStatusKey {
  if (p.status === "rejected" || p.status === "cancelled") return "no";
  if (p.status === "correction_requested") return "fix";
  if (["approved", "in_production", "completed"].includes(p.status)) return "live";
  if (p.payment_status === "paid") return "paid";
  if (p.payment_status === "pending") return "pay";
  return "new";
}

export function formatDh(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount).replace(/ | /g, " ")} DH`;
}
