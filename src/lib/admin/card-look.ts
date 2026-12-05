/** Looks des cartes de la charte (maquettes admin). */
export type CardLook = { bg: string; fg: string; logo: string; shadow: string; kind: string };

export const CARD_LOOK: Record<string, CardLook> = {
  "e-business": { bg: "#1D1A16", fg: "#FFFFFF", logo: "/brand/touchcard-mark-dark.svg", shadow: "inset 0 0 0 1px rgba(255,255,255,.08)", kind: "E-BUSINESS" },
  service: { bg: "#D7FF08", fg: "#0A0703", logo: "/brand/touchcard-mark.svg", shadow: "inset 0 0 0 1px rgba(10,7,3,.08)", kind: "PERSONNALISÉE" },
  "google-review": { bg: "#FFFFFF", fg: "#0A0703", logo: "/brand/touchcard-mark.svg", shadow: "inset 0 0 0 1px #E2E0D8", kind: "AVIS GOOGLE" },
  contact: { bg: "#0A0703", fg: "#FFFFFF", logo: "/brand/touchcard-mark-dark.svg", shadow: "none", kind: "E-CONTACT" },
};

export function lookOf(cardType: string) {
  return CARD_LOOK[cardType] ?? CARD_LOOK.contact;
}

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "TC";
}

/** « il y a 40 min », « hier », « lun. 30 nov. » (fuseau Maroc). */
export function relativeDate(iso: string | null | undefined, now = new Date()) {
  if (!iso) return "—";
  const date = new Date(iso);
  const minutes = Math.round((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24 && date.toDateString() === now.toDateString()) return `il y a ${hours} h`;
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "hier";
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Casablanca" }).format(date);
}

export function durationLabel(ms: number | null) {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const minutes = Math.max(1, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} j`;
}
