import type { ReactNode } from "react";

/** Briques visuelles de la carte publique (maquette « Carte publique – moderne »). */
const PATHS = {
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  whatsapp: "M3 21l1.7-5A9 9 0 1 1 8 19.4L3 21z",
  mail: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm-1 2 8 6 8-6",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0",
  bag: "M5 8h14l-1 13H6L5 8zm4 0V6a3 3 0 0 1 6 0v2",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm11-2v4M8 3v4M3 10h18",
  arrow: "M7 17 17 7M8 7h9v9",
  check: "m5 12 5 5 9-10",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  building: "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M8 7h4M8 11h4M8 15h4M3 21h18",
  download: "M12 3v12m-5-5 5 5 5-5M5 21h14",
  file: "M7 3h7l5 5v13H7zM14 3v6h5M9 15h6M9 18h6",
} as const;

export type PublicIconName = keyof typeof PATHS;

export function PublicIcon({ name, className = "h-[18px] w-[18px]", strokeWidth = 2 }: { name: PublicIconName; className?: string; strokeWidth?: number }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={"shrink-0 " + className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>;
}

/** Texte noir ou blanc selon la clarté de la couleur d'accent (lime → noir, bleu → blanc). */
export function onAccentColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#0A0703" : "#FFFFFF";
}

export function PublicSection({ title, aside, children, id, className = "" }: { title?: string; aside?: ReactNode; children: ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={"scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] " + className}>
      {title && <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0A0703]">{title}</h2>{aside}</div>}
      {children}
    </section>
  );
}

/**
 * Statut d'ouverture à partir d'horaires saisis librement (« Lun – Sam · 10:00 – 21:00 »).
 * Seule la première plage horaire est lue ; sans plage reconnue, aucun statut n'est affiché.
 */
export function openingStatus(hours: string, now = new Date()): { open: boolean; label: string } | null {
  const match = hours.match(/(\d{1,2})\s*[:hH]\s*(\d{2})?\s*(?:-|–|—|à|a)\s*(\d{1,2})\s*[:hH]\s*(\d{2})?/);
  if (!match) return null;
  const toMinutes = (h: string, m?: string) => Number(h) * 60 + Number(m ?? 0);
  const start = toMinutes(match[1], match[2]);
  const end = toMinutes(match[3], match[4]);
  if (start >= 24 * 60 || end > 24 * 60 || start === end) return null;
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
  const current = Number(parts.find((p) => p.type === "hour")?.value ?? 0) * 60 + Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const open = start < end ? current >= start && current < end : current >= start || current < end;
  const fmt = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return open ? { open, label: `Ouvert · jusqu’à ${fmt(end)}` } : { open, label: `Fermé · ouvre à ${fmt(start)}` };
}

const SOCIAL_PATHS: Record<string, string> = {
  instagram: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01",
  tiktok: "M14 3v11a4 4 0 1 1-4-4M14 3c.5 3 2.5 5 5 5",
  facebook: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z",
  linkedin: "M4 9h4v11H4zM6 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM11 9h4v2c.7-1.3 2-2 3.5-2C20.4 9 21 10.6 21 13v7h-4v-6c0-1.2-.4-2-1.6-2-1.1 0-1.9.8-1.9 2v6h-4z",
  youtube: "M3 8.5C3 6.6 4.6 5 6.5 5h11C19.4 5 21 6.6 21 8.5v7c0 1.9-1.6 3.5-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5zM10 9v6l5-3z",
  whatsapp: "M3 21l1.7-5A9 9 0 1 1 8 19.4L3 21z",
  telegram: "M21 4 3 11l6 2 2 6 3-4 5 4z",
};

/** Icône de réseau social (repli sur un glyphe texte pour les réseaux sans tracé). */
export function SocialGlyph({ kind, fallback }: { kind: string; fallback: string }) {
  const d = SOCIAL_PATHS[kind];
  if (!d) return <span className="text-[13px] font-bold">{fallback}</span>;
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}
