import type { ReactNode } from "react";

/** Briques visuelles communes aux sous-pages de l’espace client (maquette « Dashboard client »). */
export const clientPanel = "min-w-0 rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-6";
export const clientDarkPanel = "min-w-0 rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-6";
export const clientBtn = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0A0703] px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5";
export const clientBtnGhost = "inline-flex h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-5 text-sm font-semibold text-[#0A0703] transition hover:-translate-y-0.5 hover:border-[#0A0703]";

export function ClientPageHeader({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="tc-page-title">{title}</h1>
        {sub && <p className="mt-1.5 max-w-3xl text-base text-[#5E5A52]">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const KPI = [
  ["bg-[#0A0703] border-[#0A0703] text-white", "bg-[#D7FF08] text-[#0A0703]"],
  ["bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]", "bg-[#0A0703] text-[#D7FF08]"],
  ["bg-white border-[#ECEBE6] text-[#0A0703]", "bg-[#F6FFD0] text-[#3F5200]"],
  ["bg-white border-[#ECEBE6] text-[#0A0703]", "bg-[#EEF2FF] text-[#0135B4]"],
];

export type ClientKpi = { label: string; value: ReactNode; note?: ReactNode; chip?: string };

/** Rangée d’indicateurs : noir, lime, puis blancs — comme la vue d’ensemble. */
export function ClientKpis({ items }: { items: ClientKpi[] }) {
  const cols = items.length >= 5 ? "xl:grid-cols-5" : items.length === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4";
  return (
    <div className={`grid grid-cols-2 gap-3.5 ${cols}`}>
      {items.map((k, i) => {
        const [box, chip] = KPI[Math.min(i, 3)];
        return (
          <div key={k.label} className={`min-w-0 rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${box}`}>
            <div className="flex items-start justify-between gap-2"><span className="text-sm opacity-75">{k.label}</span>{k.chip && <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${chip}`}>{k.chip}</span>}</div>
            <div className="mt-2 truncate text-[28px] font-semibold tracking-[-0.035em] sm:text-[34px]">{k.value}</div>
            {k.note && <div className="text-[13px] opacity-60">{k.note}</div>}
          </div>
        );
      })}
    </div>
  );
}

const TONE: Record<string, string> = {
  pending: "bg-[#FFF1E0] text-[#8A4B00]", new: "bg-[#D7FF08] text-[#0A0703]",
  done: "bg-[#0A0703] text-[#D7FF08]", progress: "bg-[#EEF2FF] text-[#0135B4]", muted: "bg-[#F4F3EE] text-[#6F6B63]",
};
export function ClientPill({ tone = "muted", children }: { tone?: keyof typeof TONE | string; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${TONE[tone] ?? TONE.muted}`}>{children}</span>;
}

export function ClientEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[24px] border border-dashed border-[#E2E0D8] bg-white p-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1.5 text-sm text-[#6F6B63]">{children}</p>}
    </div>
  );
}
