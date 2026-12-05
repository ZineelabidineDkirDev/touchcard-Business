import type { ReactNode } from "react";

/** Briques visuelles de l'espace admin (charte maquette Admin). */
export function AdminTitle({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">{title}</h1><p className="mt-1.5 text-base text-[#5E5A52]">{text}</p></div>
      {action}
    </div>
  );
}

export type KpiTone = "lime" | "white" | "ink";
const TONES: Record<KpiTone, string> = {
  lime: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]",
  white: "bg-white border-[#ECEBE6] text-[#0A0703]",
  ink: "bg-[#0A0703] border-[#0A0703] text-white",
};

export function Kpi({ label, value, note, tone = "white" }: { label: string; value: ReactNode; note: string; tone?: KpiTone }) {
  return (
    <div className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${TONES[tone]}`}>
      <div className="text-sm opacity-70">{label}</div>
      <div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{value}</div>
      <div className="text-[13px] opacity-60">{note}</div>
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">{children}</div>;
}

export function Panel({ title, text, badge, children, className = "" }: { title?: string; text?: string; badge?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-[22px] ${className}`}>
      {(title || badge) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">{title && <h2 className="text-lg font-semibold tracking-[-0.02em]">{title}</h2>}{text && <p className="mt-1 text-sm text-[#6F6B63]">{text}</p>}</div>
          {badge && <span className="whitespace-nowrap rounded-full bg-[#F4F3EE] px-2.5 py-1 text-xs font-bold">{badge}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Bar({ label, value, max, tone = "ink", suffix }: { label: string; value: number; max: number; tone?: "ink" | "lime"; suffix?: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate font-medium text-[#3D3A34]">{label}</span><strong className="whitespace-nowrap">{value}{suffix && <span className="font-normal text-[#A19D94]"> {suffix}</span>}</strong></div>
      <div className="h-2 overflow-hidden rounded-full bg-[#F4F3EE]"><div className={`h-full rounded-full ${tone === "lime" ? "bg-[#D7FF08] shadow-[inset_0_0_0_1px_rgba(10,7,3,.15)]" : "bg-[#0A0703]"}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} /></div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "error"; children: ReactNode }) {
  return <p role={tone === "error" ? "alert" : "status"} className={`rounded-2xl border-[1.5px] px-4 py-3 text-sm ${tone === "ok" ? "border-[#D7FF08] bg-[#FBFFE6]" : "border-[#F3C3B8] bg-[#FFF1EE] text-[#9A2A12]"}`}>{children}</p>;
}

export const adminField = "h-11 w-full rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-4 text-sm font-medium outline-none transition focus:border-[#0A0703] focus:ring-4 focus:ring-[#D7FF08]/60";
export const adminBtn = "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition hover:-translate-y-0.5";
export const adminBtnInk = `${adminBtn} bg-[#0A0703] text-white`;
export const adminBtnGhost = `${adminBtn} border-[1.5px] border-[#E2E0D8] bg-white hover:border-[#0A0703]`;
