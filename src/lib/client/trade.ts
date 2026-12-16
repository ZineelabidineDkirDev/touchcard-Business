/** Métier du client (maquette « Dashboard client – selon le métier »), déduit des modules activés. */
export type TradeMode = "health" | "booking" | "order" | "rental" | "gym" | "school" | "quote" | "none";

export function tradeModeOf(modules: string[], hasWorkspaceConfig: boolean): TradeMode {
  const has = (id: string) => modules.includes(id);
  if (!hasWorkspaceConfig) return "none";
  if (has("doctor_appointments")) return "health";
  if (has("car_rental")) return "rental";
  if (has("gym_registration")) return "gym";
  if (has("school_registration")) return "school";
  if (has("orders")) return "order";
  if (has("bookings")) return "booking";
  if (has("quote_requests")) return "quote";
  return "none";
}

export type ClientNavItem = { label: string; href: string; key: string; module: boolean; badgeKey?: string; modules?: string[] };

/** Rubriques du menu client : socle commun + rubriques métier (fond lime clair dans la maquette). */
export function clientNav(modules: string[], hasWorkspaceConfig: boolean, hidden: string[]): ClientNavItem[] {
  const has = (...ids: string[]) => !hasWorkspaceConfig || ids.some((id) => modules.includes(id));
  const mode = tradeModeOf(modules, hasWorkspaceConfig);
  const trade: ClientNavItem[] = [];
  const add = (item: ClientNavItem) => { if (!trade.some((t) => t.label === item.label)) trade.push(item); };

  if (hasWorkspaceConfig) {
    if (modules.includes("doctor_appointments")) {
      add({ label: "Agenda & rendez-vous", href: "/dashboard/healthcare", key: "doctor_appointments", module: true, badgeKey: "health" });
    }
    if (modules.includes("car_rental")) add({ label: "Locations & véhicules", href: "/dashboard/rentals", key: "car_rental", module: true, badgeKey: "rental" });
    if (modules.includes("orders")) add({ label: "Commandes", href: "/dashboard/requests", key: "requests", module: true, badgeKey: "orders" });
    if (modules.includes("bookings") && mode !== "health") add({ label: mode === "order" ? "Réservations de tables" : "Réservations", href: "/dashboard/modules", key: "catalog", module: true, badgeKey: "appointments" });
    if (modules.includes("quote_requests")) add({ label: "Demandes de devis", href: "/dashboard/requests", key: "requests", module: true, badgeKey: "quotes" });
    if (modules.includes("gym_registration")) add({ label: "Inscriptions & abonnements", href: "/dashboard/modules", key: "gym", module: true, badgeKey: "gym" });
    if (modules.includes("school_registration")) add({ label: "Préinscriptions & programmes", href: "/dashboard/modules", key: "school", module: true, badgeKey: "school" });
    if (modules.includes("product_catalog") || modules.includes("service_catalog") || modules.includes("room_catalog")) {
      const label = modules.includes("room_catalog") ? "Chambres & tarifs" : mode === "order" && modules.includes("service_catalog") ? "Mon menu" : modules.includes("product_catalog") && !modules.includes("orders") ? "Projets & biens" : modules.includes("product_catalog") ? "Produits & catalogue" : "Prestations & tarifs";
      add({ label, href: modules.includes("product_catalog") && !modules.includes("service_catalog") && !modules.includes("room_catalog") ? "/dashboard/cards" : "/dashboard/modules", key: "catalog", module: true });
    }
    if (modules.includes("music")) add({ label: "Musique & billetterie", href: "/dashboard/modules#musique", key: "music", module: true });
    if (modules.includes("gallery")) add({ label: "Portfolio & réalisations", href: "/dashboard/modules#portfolio", key: "gallery", module: true });
    if (modules.some((id) => ["bookings", "availability_calendar", "doctor_appointments", "car_rental"].includes(id))) add({ label: "Calendrier & disponibilités", href: "/dashboard/calendar", key: "calendar", module: true });
  }

  const items: ClientNavItem[] = [
    { label: "Vue d’ensemble", href: "/dashboard", key: "overview", module: false },
    ...(has("digital_card") ? [{ label: "Ma carte NFC", href: "/dashboard/cards", key: "digital_card", module: false }] : []),
    ...trade,
    ...(has("crm_contacts") ? [{ label: "Mes contacts", href: "/dashboard/contacts", key: "crm_contacts", module: false, badgeKey: "contacts" }] : []),
    ...(has("analytics") ? [{ label: "Statistiques", href: "/dashboard/analytics", key: "analytics", module: false }] : []),
    { label: "Mon profil", href: "/dashboard/profile", key: "profile", module: false },
    { label: "Préférences", href: "/dashboard/settings", key: "settings", module: false },
  ];
  return items.filter((item) => item.key === "overview" || item.key === "settings" || !hidden.includes(item.key));
}

export const OFFER_LABELS: Record<string, string> = { contact: "E-Contact", "google-review": "Avis Google", "e-business": "E-Business", service: "Personnalisée" };
