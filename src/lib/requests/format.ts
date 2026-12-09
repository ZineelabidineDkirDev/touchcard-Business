/** Outils partagés par les écrans « demandes reçues » du tableau de bord. */

/** Numéro saisi par un client (0661…, +33…, 0039…) → format international pour wa.me. */
export function whatsappNumber(phone: string) {
  let digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "212" + digits.slice(1);
  if (digits.length === 9 && /^[5-7]/.test(digits)) digits = "212" + digits;
  return digits;
}

export function whatsappLink(phone: string | null | undefined, text: string) {
  if (!phone) return "";
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : "";
}

/** « Bonjour Sophie, ici Riad Dar Lalla. » */
export function greeting(name: string | null | undefined, org: string) {
  const first = String(name ?? "").trim().split(/\s+/)[0];
  return `Bonjour${first ? " " + first : ""}, ici ${org || "notre équipe"}.`;
}

export function formatDH(value: unknown) {
  return `${Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 }).replace(/[  ]/g, " ")} DH`;
}

const TZ = "Africa/Casablanca";

export function receivedLabel(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 24 * 60) return `il y a ${Math.round(minutes / 60)} h`;
  return "le " + new Date(iso).toLocaleString("fr-FR", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" });
}

/** « vendredi 18 décembre à 15:00 » */
export function dateTimeLabel(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

/** « vendredi 18 décembre 2026 » (accepte aussi une date seule AAAA-MM-JJ) */
export function dayLabel(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T12:00:00Z") : new Date(value);
  return date.toLocaleDateString("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function shortDayLabel(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T12:00:00Z") : new Date(value);
  return date.toLocaleDateString("fr-FR", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
}

export type RequestAction = { status: string; label: string; primary?: boolean };

/** Statuts qui ferment une demande : on propose de la rouvrir. */
export const CLOSED_STATUSES = ["completed", "rejected", "cancelled", "enrolled"];
