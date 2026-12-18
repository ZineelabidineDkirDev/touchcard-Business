/** Statuts admin affichés (maquette Admin) dérivés du statut de la demande et du paiement. */
export type AdminStatusKey = "new" | "pay" | "paid" | "setup" | "live" | "fix" | "no";

export type AdminStatusSource = {
  status: string;
  payment_status?: string | null;
  client_access_enabled?: boolean | null;
  password_initialized?: boolean | null;
};

export const CARD_PRICES: Record<string, number> = { contact: 149, "google-review": 199, "e-business": 399, service: 499 };
/** Chaque carte supplémentaire de la même commande (même modèle, même profil). */
export const EXTRA_CARD_PRICE = 29;
export const MAX_CARDS = 10;

/** Nombre de cartes commandées (1 par défaut, borné à 1–MAX_CARDS). */
export function cardQuantity(p: { quantity?: number | null }) {
  const n = Math.round(Number(p.quantity ?? 1));
  return Number.isFinite(n) ? Math.min(MAX_CARDS, Math.max(1, n)) : 1;
}

/** Montant d'une commande : prix du modèle + EXTRA_CARD_PRICE par carte supplémentaire. */
export function orderAmount(unitPrice: number | undefined, quantity: number, extra = EXTRA_CARD_PRICE) {
  if (!unitPrice) return 0;
  return unitPrice + (Math.max(1, quantity) - 1) * extra;
}

export const CARD_LABELS: Record<string, string> = { contact: "E-Contact", "google-review": "Avis Google", "e-business": "E-Business", service: "Personnalisée" };

export function adminStatusKey(p: AdminStatusSource): AdminStatusKey {
  if (p.status === "rejected" || p.status === "cancelled") return "no";
  if (p.status === "correction_requested") return "fix";
  // Validée : « live » seulement quand l'accès client est réellement ouvert, sinon « setup » (accès à finaliser).
  if (["approved", "in_production", "completed"].includes(p.status)) return p.client_access_enabled ? "live" : "setup";
  if (p.payment_status === "paid") return "paid";
  if (p.payment_status === "pending") return "pay";
  return "new";
}

/** Libellé de l'étape « setup » : le client doit d'abord créer son mot de passe, puis l'admin ouvre l'accès. */
export function setupLabel(p: AdminStatusSource) {
  return p.password_initialized ? "Accès à ouvrir" : "Mot de passe à créer";
}

/** Demande validée (payée et espace créé), que l'accès soit ouvert ou non. */
export function isValidatedKey(k: AdminStatusKey) {
  return k === "setup" || k === "live";
}

export function formatDh(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount).replace(/ | /g, " ")} DH`;
}
