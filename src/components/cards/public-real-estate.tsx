"use client";

import { useState } from "react";

type Project = { id: string; name: string; description: string | null; price: number; currency: string; image_url: string | null };

const TONES = ["#D7FF08", "#E4E1D9", "#0135B4", "#C8C2B4"];
const money = (value: number, currency: string) => `${Number(value).toLocaleString("fr-FR")} ${currency === "MAD" ? "DH" : currency}`;

/** Ouvre la fiche de demande (devis ou visite) déjà remplie avec le projet choisi. */
function ask(type: "quote" | "booking", project: Project) {
  window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type, message: `Projet : ${project.name}\n` } }));
}

/** Illustration d'immeuble quand l'agence n'a pas encore mis de photo du projet. */
function BuildingIllustration({ seed }: { seed: string }) {
  const tone = TONES[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];
  const windows = (x: number, y: number, cols: number, rows: number) => Array.from({ length: cols * rows }, (_, i) => <rect key={`${x}-${i}`} x={x + (i % cols) * 16} y={y + Math.floor(i / cols) * 18} width="9" height="11" rx="1.5" fill="#0A0703" opacity=".8" />);
  return <div aria-hidden="true" className="flex aspect-[16/9] items-end justify-center bg-[#F4F3EE] px-6 pt-12">
    <svg viewBox="0 0 300 150" className="h-full w-full max-w-[320px]">
      <rect x="40" y="58" width="78" height="92" rx="4" fill="#FFFFFF" stroke="#0A0703" strokeWidth="3" />
      {windows(52, 70, 4, 4)}
      <rect x="112" y="14" width="88" height="136" rx="4" fill={tone} stroke="#0A0703" strokeWidth="3" />
      {windows(125, 28, 4, 5)}
      <rect x="194" y="78" width="70" height="72" rx="4" fill="#FFFFFF" stroke="#0A0703" strokeWidth="3" />
      {windows(205, 90, 3, 3)}
      <rect x="146" y="124" width="20" height="26" rx="2" fill="#0A0703" />
      <rect x="20" y="147" width="260" height="3" rx="1.5" fill="#0A0703" />
    </svg>
  </div>;
}

const FIRST_VISIBLE = 2;

export function PublicRealEstateProjects({ projects, mark, priceOnRequest, allowQuotes, allowBookings }: { projects: Project[]; mark: string; priceOnRequest: boolean; allowQuotes: boolean; allowBookings: boolean }) {
  const [showAll, setShowAll] = useState(false);
  const hidden = Math.max(0, projects.length - FIRST_VISIBLE);
  const visible = showAll ? projects : projects.slice(0, FIRST_VISIBLE);
  return <section id="projets" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]">
    <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">Nos projets</h2><span className="text-xs text-[#6F6B63]">{projects.length} projet{projects.length > 1 ? "s" : ""}</span></div>
    <div className="mt-3.5 grid gap-3">{visible.map((project) => {
      const details = (project.description ?? "").split(/\s+·\s+|\n/).map((part) => part.trim()).filter(Boolean);
      const chips = details.length > 1 ? details : [];
      const showPrice = !priceOnRequest && Number(project.price) > 0;
      return <article key={project.id} className="overflow-hidden rounded-[20px] border border-[#ECEBE6]">
        <div className="relative">
          {project.image_url ? <img src={project.image_url} alt={project.name} loading="lazy" className="aspect-[16/9] w-full object-cover" /> : <BuildingIllustration seed={project.id + project.name} />}
          <span className="absolute left-3 top-3 rounded-full bg-[#0A0703] px-3 py-1.5 text-[12.5px] font-semibold text-white">{showPrice ? <>À partir de <span style={{ color: mark }}>{money(project.price, project.currency)}</span></> : "Prix sur demande"}</span>
        </div>
        <div className="p-4">
          <h3 className="text-[16px] font-semibold leading-5">{project.name}</h3>
          {chips.length > 0
            ? <div className="mt-2.5 flex flex-wrap gap-1.5">{chips.slice(0, 5).map((chip) => <span key={chip} className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-[11.5px] font-medium text-[#3D3A34]">{chip}</span>)}</div>
            : project.description && <p className="mt-1.5 text-[13px] leading-5 text-[#6F6B63]">{project.description}</p>}
          {(allowQuotes || allowBookings) && <div className={`mt-3.5 grid gap-2 ${allowQuotes && allowBookings ? "grid-cols-2" : ""}`}>
            {allowQuotes && <button type="button" onClick={() => ask("quote", project)} className="h-11 rounded-full bg-[#0A0703] text-[13px] font-semibold transition active:scale-[.98]" style={{ color: mark }}>Demander un devis</button>}
            {allowBookings && <button type="button" onClick={() => ask("booking", project)} className="h-11 rounded-full border border-[#0A0703] text-[13px] font-semibold transition active:scale-[.98]">Planifier une visite</button>}
          </div>}
        </div>
      </article>;
    })}</div>
    {hidden > 0 && <button type="button" aria-expanded={showAll} onClick={() => { setShowAll(!showAll); if (showAll) document.getElementById("projets")?.scrollIntoView({ behavior: "smooth" }); }}
      className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#F4F3EE] text-[14px] font-semibold transition active:scale-[.98]">
      {showAll ? "Voir moins" : `Voir plus de projets (+${hidden})`}
      <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-4 w-4 transition ${showAll ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
    </button>}
  </section>;
}
