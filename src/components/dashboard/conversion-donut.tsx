"use client";

import { useState } from "react";

export type DonutSegment = { key: string; label: string; n: number; color: string };
export type DonutRate = { label: string; pct: number };

const SIZE = 180;
const STROKE = 26;
const R = (SIZE - STROKE) / 2 - 2;
const C = 2 * Math.PI * R;
const GAP = 2; // espace blanc de 2 px entre deux parts

/**
 * Anneau de conversion : chaque demande de la période tombe dans une seule étape (les parts font le total).
 * Survol ou toucher d'une part ou d'une ligne de légende : le centre affiche son nombre et sa part.
 */
export function ConversionDonut({ segments, total, rates }: { segments: DonutSegment[]; total: number; rates: DonutRate[] }) {
  const [active, setActive] = useState<string | null>(null);
  const shown = segments.filter((s) => s.n > 0);
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const goal = segments[0];
  const focus = segments.find((s) => s.key === active) ?? null;

  // Début de chaque part = somme des parts précédentes.
  const arcs = shown.map((s, i) => {
    const len = (s.n / total) * C;
    const offset = shown.slice(0, i).reduce((t, p) => t + (p.n / total) * C, 0);
    return { ...s, dash: shown.length > 1 ? Math.max(len - GAP, 0.5) : len, offset };
  });

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
      <div className="relative mx-auto h-[180px] w-[180px]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full -rotate-90" role="img"
          aria-label={`Conversion : ${segments.map((s) => `${s.label} ${s.n}`).join(", ")}, sur ${total} demandes`}>
          {/* Piste claire : donne un bord aux parts lime sur fond blanc */}
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="#F4F3EE" strokeWidth={STROKE + 4} />
          {arcs.map((a) => (
            <circle key={a.key} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={a.color}
              strokeWidth={active === a.key ? STROKE + 4 : STROKE}
              strokeDasharray={`${a.dash} ${C - a.dash}`} strokeDashoffset={-a.offset}
              className="cursor-pointer transition-[stroke-width,opacity] duration-150"
              style={{ opacity: active && active !== a.key ? 0.35 : 1 }}
              onMouseEnter={() => setActive(a.key)} onMouseLeave={() => setActive(null)}
              onClick={() => setActive((k) => (k === a.key ? null : a.key))}>
              <title>{`${a.label} : ${a.n} (${pct(a.n)} %)`}</title>
            </circle>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {total === 0 ? <span className="text-sm text-[#6F6B63]">Aucune demande</span> : focus ? <>
            <span className="text-[30px] font-semibold leading-none tracking-[-0.03em]">{focus.n}</span>
            <span className="mt-1 text-xs font-semibold text-[#0A0703]">{pct(focus.n)} %</span>
            <span className="mt-0.5 max-w-[104px] text-[11px] leading-tight text-[#6F6B63]">{focus.label}</span>
          </> : <>
            <span className="text-[30px] font-semibold leading-none tracking-[-0.03em]">{pct(goal.n)} %</span>
            <span className="mt-1 text-xs font-semibold text-[#0A0703]">{goal.n} sur {total}</span>
            <span className="mt-0.5 text-[11px] text-[#6F6B63]">accès ouverts</span>
          </>}
        </div>
      </div>

      <div className="min-w-0">
        <ul className="grid gap-1">
          {segments.map((s) => (
            <li key={s.key}>
              <button type="button" onMouseEnter={() => setActive(s.key)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(s.key)} onBlur={() => setActive(null)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${active === s.key ? "bg-[#F4F3EE]" : "hover:bg-[#F4F3EE]"}`}>
                <span className="h-3 w-3 flex-none rounded-[4px] shadow-[inset_0_0_0_1px_rgba(10,7,3,.18)]" style={{ background: s.color }} />
                <span className="min-w-0 flex-1 truncate text-[#3D3A34]">{s.label}</span>
                <strong className="tabular-nums">{s.n}</strong>
                <span className="w-11 text-right text-xs tabular-nums text-[#6F6B63]">{pct(s.n)} %</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#ECEBE6] pt-3">
          {rates.map((r) => (
            <span key={r.label} className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F3EE] px-2.5 py-1 text-xs text-[#3D3A34]">
              {r.label}<strong className="tabular-nums text-[#0A0703]">{r.pct} %</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
