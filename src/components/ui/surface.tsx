import type { HTMLAttributes, ReactNode } from "react";

export type SurfaceTone = "white" | "paper" | "ink" | "lime" | "mat";

const tones: Record<SurfaceTone, string> = {
  white: "bg-white text-ink border border-line",
  paper: "bg-paper text-ink",
  ink: "bg-ink text-white",
  lime: "bg-lime-brand text-ink",
  mat: "bg-mat text-white",
};

/** Bloc arrondi de la charte (cartes du dashboard, sections, panneaux). */
export function Surface({ tone = "white", className = "", children, ...rest }: { tone?: SurfaceTone; className?: string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-[28px] p-6 ${tones[tone]} ${className}`} {...rest}>{children}</div>;
}

export type BadgeTone = "lime" | "ink" | "paper" | "warning" | "success" | "info" | "muted";

const badgeTones: Record<BadgeTone, string> = {
  lime: "bg-lime-brand text-ink",
  ink: "bg-ink text-lime-brand",
  paper: "bg-paper text-ink",
  warning: "bg-[#FFF1E0] text-[#8A4B00]",
  success: "bg-[#E9F9EE] text-[#106B33]",
  info: "bg-[#EEF2FF] text-brand-blue",
  muted: "bg-paper text-muted-2",
};

/** Pastille de statut. */
export function Badge({ tone = "lime", className = "", children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${badgeTones[tone]} ${className}`}>{children}</span>;
}
