"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/components/ui/motion";
import { updateAppointmentStatus, updateGymRegistrationStatus, updateSchoolEnrollmentStatus, setBusinessAvailabilityRuleState, setBusinessCatalogItemVisibility, setGymPlanVisibility, setSchoolProgramVisibility } from "@/app/actions/business-modules";
import { updateHealthcareAppointmentStatus, setHealthcareAvailabilityRuleState, updateRentalBookingStatus, setRentalVehiclePublished, setHealthcareServiceVisibility } from "@/app/actions/industry-modules";
import { updateWorkspaceRequestStatus } from "@/app/actions/workspace-requests";
import { lookOf } from "@/lib/admin/card-look";
import type { TradeMode } from "@/lib/client/trade";

export type OverviewData = {
  hello: string; fullName: string; biz: string; offer: string; offerType: string; slug: string | null; published: boolean;
  kpis: { label: string; value: string; note: string; chip: string }[];
  views7: { x: string; v: number }[]; views30: { x: string; v: number }[]; total7: number; total30: number; up: boolean;
  mode: TradeMode; module: { kicker: string; title: string; col?: string; action?: string; done?: string; catTitle?: string }; shop: boolean;
  appts: { id: string; table: "health" | "business"; startsAt: string; endsAt: string | null; who: string; what: string; status: string; phone: string }[];
  availability: { id: string; table: "health" | "business"; day: string; range: string; on: boolean }[];
  orders: { id: string; ref: string; who: string; items: string; total: string; col: number }[];
  leads: { id: string; table: "rental" | "gym" | "school" | "request"; who: string; phone: string; item: string; when: string; pending: boolean; status: string }[];
  catalog: { id: string; kind: string; itemType?: string; name: string; price: string; on: boolean }[];
  contacts: { id: string; name: string; company: string; source: string; date: string; fresh: boolean }[];
  notifications: { tag: string; title: string; desc: string; when: string; href: string }[];
  checklist: { label: string; done: boolean; href: string }[];
  rubriques: { key: string; label: string; todo: string; href: string; ready: boolean }[];
};

const TZ = "Africa/Casablanca";
const dayOf = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
const panel = "min-w-0 rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-6";
const APPT: Record<string, [string, string, string, string]> = {
  confirmed: ["Confirmé", "#0A0703", "#D7FF08", "#0A0703"], completed: ["Terminé", "#0A0703", "#D7FF08", "#0A0703"],
  pending: ["À confirmer", "#FFF1E0", "#8A4B00", "#F2B45A"], rejected: ["Refusé", "#F4F3EE", "#8C887E", "#D9D6CC"], cancelled: ["Annulé", "#F4F3EE", "#8C887E", "#D9D6CC"],
};

function Pending({ children, className }: { children: ReactNode; className: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} className={`${className} disabled:opacity-60`}>{pending ? "…" : children}</button>;
}

function Switch({ on, label, dark }: { on: boolean; label: string; dark?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={pending}
      className={`flex h-6 w-[42px] flex-none rounded-full p-[3px] transition-colors disabled:opacity-60 ${on ? "justify-end bg-[#D7FF08]" : dark ? "justify-start bg-white/20" : "justify-start bg-[#E2E0D8]"}`}>
      <span className={`h-[18px] w-[18px] rounded-full ${on ? "bg-[#0A0703]" : "bg-white"}`} />
    </button>
  );
}

const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 17 17 7M8 7h9v9" /></svg>;

export function ClientOverview({ data: d }: { data: OverviewData }) {
  const reduce = useReducedMotion();
  const [range, setRange] = useState<"7" | "30">("7");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => { const t = window.setTimeout(() => setOrigin(window.location.origin), 0); return () => window.clearTimeout(t); }, []);
  const profileUrl = d.slug ? `${origin ? origin.replace(/^https?:\/\//, "") : ""}/p/${d.slug}` : "Lien disponible après création de la carte";
  const share = async () => {
    if (!d.slug) return;
    const url = `${window.location.origin}/p/${d.slug}`;
    try { if (navigator.share) { await navigator.share({ title: d.biz, url }); return; } await navigator.clipboard.writeText(url); setCopied(true); } catch { /* annulé */ }
  };
  const copy = async () => { if (!d.slug) return; try { await navigator.clipboard.writeText(`${window.location.origin}/p/${d.slug}`); setCopied(true); } catch { /* refusé */ } };
  const up = (i: number) => reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: i * 0.06, ease: EASE } };

  const series = range === "7" ? d.views7 : d.views30;
  const max = Math.max(4, ...series.map((s) => s.v));
  const peak = series.reduce((best, s, i) => (s.v > best.v ? { v: s.v, i } : best), { v: -1, i: 0 });
  const total = range === "7" ? d.total7 : d.total30;
  const look = lookOf(d.offerType);
  const KPI = [
    "bg-[#0A0703] border-[#0A0703] text-white", "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]",
    "bg-white border-[#ECEBE6] text-[#0A0703]", "bg-white border-[#ECEBE6] text-[#0A0703]",
  ];
  const CHIP = ["bg-[#D7FF08] text-[#0A0703]", "bg-[#0A0703] text-[#D7FF08]", "bg-[#F6FFD0] text-[#3F5200]", "bg-[#EEF2FF] text-[#0135B4]"];

  return (
    <div className="tc-client-ui flex flex-col gap-5">
      <motion.div {...up(0)} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Bonjour{d.hello ? ` ${d.hello}` : ""}</h1>
          <p className="mt-1.5 text-base text-[#5E5A52]">Voici l’activité de {d.biz} cette semaine.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.slug && d.published
            ? <a href={`/p/${d.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0A0703] px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5"><span className="h-2 w-2 rounded-full bg-[#D7FF08]" />Voir ma page en ligne</a>
            : <Link href="/dashboard/cards" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0A0703] px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5"><span className="h-2 w-2 rounded-full bg-[#D7FF08]" />Publier ma carte</Link>}
          <Link href="/dashboard/cards" className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-5 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>Modifier mon profil
          </Link>
          {d.slug && <button type="button" onClick={share} className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-5 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>{copied ? "Lien copié ✓" : "Partager"}
          </button>}
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {d.kpis.map((k, i) => (
          <motion.div key={k.label} {...up(1 + i * 0.5)} className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${KPI[i]}`}>
            <div className="flex items-start justify-between gap-2"><span className="text-sm opacity-75">{k.label}</span><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${CHIP[i]}`}>{k.chip}</span></div>
            <div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{k.value}</div>
            <div className="text-[13px] opacity-60">{k.note}</div>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap items-stretch gap-5">
        <motion.section {...up(2)} className={`${panel} flex flex-[3_1_520px] flex-col`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-lg font-semibold tracking-[-0.02em]">{d.up ? "Les vues de votre profil sont en hausse" : "Les vues de votre profil"}</h2>
              <p className="mt-1 text-sm text-[#6F6B63]">{total ? `${total} vue${total > 1 ? "s" : ""} sur ${range} jours · pic ${range === "7" ? series[peak.i].x : `le ${peak.i + 1}${peak.i === 0 ? "er" : ""} jour`} (${peak.v})` : `Aucune vue sur ${range} jours pour le moment. Partagez votre lien ou votre QR code.`}</p></div>
            <div role="tablist" aria-label="Période" className="flex gap-1 rounded-full bg-[#F4F3EE] p-1">
              {(["7", "30"] as const).map((r) => <button key={r} type="button" role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={`h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${range === r ? "bg-[#0A0703] text-white" : "text-[#5E5A52]"}`}>{r} jours</button>)}
            </div>
          </div>
          <div className="mt-5 flex min-h-[200px] flex-1 gap-3">
            <div aria-hidden="true" className="flex flex-col justify-between pb-6 text-right text-[11px] text-[#A19D94]"><span>{max}</span><span>{Math.round(max / 2)}</span><span>0</span></div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div role="img" aria-label={`Vues par jour sur ${range} jours`} className={`flex min-h-[176px] flex-1 items-end border-b border-[#ECEBE6] ${range === "7" ? "gap-[18px]" : "gap-[5px]"}`}>
                {series.map((s, i) => {
                  const last = i === series.length - 1;
                  return (
                    <div key={i} className="relative flex h-full flex-1 items-end">
                      {last && <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-[#0A0703] px-2 py-0.5 text-[11px] font-bold text-[#D7FF08]">{s.v}</span>}
                      <span className={`w-full rounded-t-[8px] ${last ? "bg-[#0A0703]" : range === "7" ? "bg-[#D7FF08]" : "bg-[#E3E1DA]"}`} style={{ height: `${Math.max(s.v ? 6 : 2, (s.v / max) * 88)}%` }} />
                    </div>
                  );
                })}
              </div>
              <div aria-hidden="true" className={`flex pt-2 ${range === "7" ? "gap-[18px]" : "gap-[5px]"}`}>{series.map((s, i) => <span key={i} className="flex-1 text-center text-[11px] capitalize text-[#A19D94]">{s.x}</span>)}</div>
            </div>
          </div>
        </motion.section>

        <motion.section {...up(2)} className="relative flex min-w-0 flex-[2_1_320px] flex-col gap-4 overflow-hidden rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-6">
          <div aria-hidden="true" className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#D7FF08]/15" />
          <div className="relative flex items-center justify-between"><h2 className="text-lg font-semibold">Ma carte NFC</h2>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${d.published ? "bg-[#D7FF08] text-[#0A0703]" : "bg-white/10 text-white/70"}`}><span className={`h-1.5 w-1.5 rounded-full ${d.published ? "bg-[#0A0703]" : "bg-white/50"}`} />{d.published ? "Active" : d.slug ? "Brouillon" : "À créer"}</span>
          </div>
          <div className="relative flex aspect-[1.586] w-full max-w-[340px] flex-col justify-between self-center rounded-[18px] p-5" style={{ background: look.bg, color: look.fg, boxShadow: `${look.shadow === "none" ? "inset 0 0 0 1px rgba(255,255,255,.12)" : look.shadow}, 0 24px 40px -24px rgba(0,0,0,.6)` }}>
            <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2"><img src={look.logo} alt="" className="h-6 w-6" /><span className="text-sm font-semibold">TouchCard</span></span><span className="text-[10px] tracking-[.2em] opacity-70">{d.offer.toUpperCase()}</span></div>
            <div className="min-w-0"><div className="truncate text-lg font-semibold">{d.fullName}</div><div className="truncate text-xs opacity-70">{d.biz}</div></div>
          </div>
          <div className="relative flex items-center gap-2 rounded-full bg-white/10 p-1.5 ps-4">
            <span className="min-w-0 flex-1 truncate text-[13px] text-white/80">{profileUrl}</span>
            {d.slug && <button type="button" onClick={copy} className="h-8 whitespace-nowrap rounded-full bg-[#D7FF08] px-3.5 text-xs font-bold text-[#0A0703]">{copied ? "Copié ✓" : "Copier le lien"}</button>}
          </div>
          <div className="relative grid grid-cols-2 gap-2">
            <Link href="/dashboard/cards" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-semibold transition hover:bg-white/10">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M20 20h.01M17 17h3v3" /></svg>QR code
            </Link>
            {d.slug && d.published
              ? <a href={`/p/${d.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-semibold transition hover:bg-white/10">Voir ma page <Arrow /></a>
              : <Link href="/dashboard/cards" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-semibold transition hover:bg-white/10">Configurer</Link>}
          </div>
        </motion.section>
      </div>

      {d.rubriques.length > 0 && <Rubriques d={d} />}
      <TradeModule d={d} />

      <div className="flex flex-wrap items-stretch gap-5">
        <section className={`${panel} flex-[3_1_520px]`}>
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold tracking-[-0.02em]">Derniers contacts</h2><Link href="/dashboard/contacts" className="text-sm font-semibold hover:underline">Tout voir</Link></div>
          <div className="mt-3 overflow-x-auto">
            {d.contacts.length ? (
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead><tr className="text-left text-[13px] text-[#6F6B63]">{["Contact", "Source", "Date", "Statut"].map((h) => <th key={h} className="px-2 py-2.5 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {d.contacts.map((c, i) => (
                    <tr key={c.id} className="border-t border-[#ECEBE6]">
                      <td className="px-2 py-3"><div className="flex items-center gap-2.5"><span className={`inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full text-xs font-bold ${i % 2 ? "bg-[#F4F3EE]" : "bg-[#0A0703] text-[#D7FF08]"}`}>{c.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span><span className="min-w-0"><span className="block whitespace-nowrap font-semibold">{c.name}</span>{c.company !== "—" && <span className="block text-xs text-[#6F6B63]">{c.company}</span>}</span></div></td>
                      <td className="whitespace-nowrap px-2 py-3">{c.source}</td>
                      <td className="whitespace-nowrap px-2 py-3 text-[#6F6B63]">{c.date}</td>
                      <td className="px-2 py-3"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${c.fresh ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{c.fresh ? "Nouveau" : "Contact"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">Les personnes qui enregistrent votre carte ou vous écrivent apparaîtront ici.</p>}
          </div>
        </section>

        <section className={`${panel} flex flex-[2_1_320px] flex-col`}>
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold tracking-[-0.02em]">Dernières notifications</h2><span className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-xs font-bold">Activité</span></div>
          <div className="mt-3 flex-1">
            {d.notifications.length ? d.notifications.map((n, i) => (
              <Link key={i} href={n.href} className="flex items-start gap-3 border-t border-[#ECEBE6] py-3 first:border-t-0 transition-colors hover:bg-[#FAFAF7]">
                <span className={`inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl text-[10px] font-bold tracking-wide ${i === 0 ? "bg-[#0A0703] text-[#D7FF08]" : i === 1 ? "bg-[#D7FF08] text-[#0A0703]" : "bg-[linear-gradient(135deg,#0135B4,#6A4DF4)] text-white"}`}>{n.tag}</span>
                <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><span className="text-sm font-semibold">{n.title}</span><span className="whitespace-nowrap text-xs text-[#A19D94]">{n.when}</span></div><div className="mt-0.5 truncate text-[13px] text-[#6F6B63]">{n.desc}</div></div>
              </Link>
            )) : <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">Aucune activité récente.</p>}
          </div>
          <Link href={d.mode === "order" || d.mode === "quote" ? "/dashboard/requests" : d.mode === "health" ? "/dashboard/healthcare" : d.mode === "rental" ? "/dashboard/rentals" : "/dashboard/modules"} className="mt-3 inline-flex h-11 items-center justify-center rounded-full border-[1.5px] border-[#E2E0D8] text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]">Voir toutes les demandes</Link>
        </section>
      </div>
    </div>
  );
}

/** Rubriques de la carte publique créées pour la formule du client : prêtes ou à compléter. */
function Rubriques({ d }: { d: OverviewData }) {
  const todo = d.rubriques.filter((r) => !r.ready);
  const ready = d.rubriques.length - todo.length;
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="text-xs font-bold tracking-[.14em] text-[#6F6B63]">MA CARTE</div><h2 className="mt-1 text-xl font-semibold tracking-[-0.02em]">{todo.length ? "Rubriques à compléter" : "Toutes vos rubriques sont prêtes"}</h2></div>
        <span className="rounded-full bg-[#D7FF08] px-3 py-1 text-xs font-bold">{ready}/{d.rubriques.length} prêtes</span>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {[...todo, ...d.rubriques.filter((r) => r.ready)].map((r) => (
          <Link key={r.key} href={r.href} className={`flex items-start gap-3 rounded-[18px] border p-3.5 transition hover:-translate-y-0.5 hover:border-[#0A0703] ${r.ready ? "border-[#ECEBE6]" : "border-[#0A0703] bg-[#FBFFE6]"}`}>
            <span className={`mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold ${r.ready ? "bg-[#D7FF08]" : "bg-[#0A0703] text-[#D7FF08]"}`}>{r.ready ? "✓" : "!"}</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">{r.label}</span><span className="mt-0.5 block text-xs leading-[1.45] text-[#6F6B63]">{r.ready ? "Prête sur votre carte" : r.todo}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function TradeModule({ d }: { d: OverviewData }) {
  const m = d.module;
  const head = (right?: ReactNode) => (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><div className="text-xs font-bold tracking-[.14em] text-[#6F6B63]">{m.kicker}</div><h2 className="mt-1 text-xl font-semibold tracking-[-0.02em]">{m.title}</h2></div>{right}
    </div>
  );

  if (d.mode === "none") {
    const done = d.checklist.filter((c) => c.done).length;
    return (
      <section className={panel}>
        {head(<span className="rounded-full bg-[#D7FF08] px-3 py-1 text-xs font-bold">{Math.round((done / d.checklist.length) * 100)} % terminé</span>)}
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#F4F3EE]"><div className="h-full rounded-full bg-[#0A0703]" style={{ width: `${(done / d.checklist.length) * 100}%` }} /></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {d.checklist.map((c, i) => (
            <Link key={c.label} href={c.href} className="flex items-center gap-3 rounded-[18px] border border-[#ECEBE6] p-3.5 transition hover:-translate-y-0.5 hover:border-[#0A0703]">
              <span className={`inline-flex h-8 w-8 flex-none items-center justify-center rounded-full text-xs font-bold ${c.done ? "bg-[#D7FF08]" : "bg-[#F4F3EE] text-[#6F6B63]"}`}>{c.done ? "✓" : i + 1}</span>
              <span className={`text-sm font-semibold ${c.done ? "text-[#6F6B63]" : ""}`}>{c.label}</span>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-wrap items-stretch gap-5">
      {(d.mode === "health" || d.mode === "booking") && <Agenda d={d} head={head} />}
      {d.mode === "order" && <Orders d={d} head={head} />}
      {["rental", "gym", "school", "quote"].includes(d.mode) && <Leads d={d} head={head} />}
      {(d.mode === "health" || d.mode === "booking") ? <Availability d={d} /> : <Catalog d={d} />}
    </div>
  );
}

function Agenda({ d, head }: { d: OverviewData; head: (r?: ReactNode) => ReactNode }) {
  const [day, setDay] = useState(0);
  const today = dayOf(new Date()); const tomorrow = dayOf(new Date(Date.now() + 86400000));
  const list = d.appts.filter((a) => { const k = dayOf(new Date(a.startsAt)); return day === 0 ? k <= today : day === 1 ? k === tomorrow : true; });
  const action = d.mode === "health" ? updateHealthcareAppointmentStatus : updateAppointmentStatus;
  return (
    <section className={`${panel} flex-[3_1_520px]`}>
      {head(
        <div role="tablist" aria-label="Période" className="flex gap-1 rounded-full bg-[#F4F3EE] p-1">
          {["Aujourd’hui", "Demain", "Semaine"].map((l, i) => <button key={l} type="button" role="tab" aria-selected={day === i} onClick={() => setDay(i)} className={`h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${day === i ? "bg-[#0A0703] text-white" : "text-[#5E5A52]"}`}>{l}</button>)}
        </div>
      )}
      <div className="mt-4 grid gap-2">
        {list.length ? list.map((a) => {
          const st = APPT[a.status] ?? APPT.pending;
          const s = new Date(a.startsAt);
          const dur = a.endsAt ? Math.round((new Date(a.endsAt).getTime() - s.getTime()) / 60000) : 0;
          return (
            <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-[18px] border border-[#ECEBE6] p-3 ps-0" style={{ boxShadow: `inset 4px 0 0 ${st[3]}` }}>
              <div className="w-[76px] flex-none ps-4"><div className="text-[15px] font-semibold">{s.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ })}</div><div className="text-xs text-[#6F6B63]">{day === 2 ? s.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", timeZone: TZ }) : dur > 0 ? `${dur} min` : ""}</div></div>
              <div className="min-w-0 flex-1"><div className="truncate font-semibold">{a.who}</div><div className="truncate text-[13px] text-[#6F6B63]">{a.what}</div></div>
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: st[1], color: st[2] }}>{st[0]}</span>
                {a.status === "pending" && <>
                  <form action={action}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="status" value="confirmed" /><Pending className="h-8 rounded-full bg-[#0A0703] px-3 text-xs font-semibold text-white">Confirmer</Pending></form>
                  <form action={action}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="status" value="rejected" /><Pending className="h-8 rounded-full border-[1.5px] border-[#E2E0D8] px-3 text-xs font-semibold">Refuser</Pending></form>
                </>}
              </div>
            </div>
          );
        }) : <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">{day === 0 ? "Aucun rendez-vous aujourd’hui." : day === 1 ? "Aucun rendez-vous demain." : "Aucun rendez-vous cette semaine."}</p>}
      </div>
    </section>
  );
}

function Availability({ d }: { d: OverviewData }) {
  const action = d.mode === "health" ? setHealthcareAvailabilityRuleState : setBusinessAvailabilityRuleState;
  const pending = d.appts.filter((a) => a.status === "pending").length;
  return (
    <section className="flex min-w-0 flex-[2_1_320px] flex-col gap-1 rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-6">
      <h2 className="text-lg font-semibold">Mes disponibilités</h2>
      <p className="mb-2 text-sm text-white/60">Les créneaux affichés sur votre page suivent ces horaires.</p>
      {d.availability.length ? d.availability.map((h) => (
        <form key={h.id} action={action} className="flex items-center gap-3 border-t border-white/10 py-2.5 first-of-type:border-t-0">
          <input type="hidden" name="id" value={h.id} /><input type="hidden" name="is_available" value={String(!h.on)} />
          <span className="w-[86px] text-sm font-semibold">{h.day}</span>
          <span className={`min-w-0 flex-1 truncate text-sm ${h.on ? "text-white" : "text-white/45"}`}>{h.on ? h.range : "Fermé"}</span>
          <Switch on={h.on} label={`Ouvert le ${h.day}`} dark />
        </form>
      )) : <p className="rounded-2xl bg-white/5 p-4 text-sm text-white/60">Aucun horaire défini.</p>}
      <Link href="/dashboard/calendar" className="mt-2 text-sm font-semibold text-[#D7FF08] hover:underline">Gérer mes horaires →</Link>
      {d.mode === "health" && <div className="mt-3 rounded-2xl bg-[#D7FF08] p-3.5 text-[#0A0703]"><div className="text-[13px] font-semibold">Demandes de consultation</div><div className="text-xl font-semibold">{pending} à traiter</div></div>}
    </section>
  );
}

function Orders({ d, head }: { d: OverviewData; head: (r?: ReactNode) => ReactNode }) {
  const cols = d.shop ? ["Nouvelles", "À expédier", "Expédiées"] : ["Nouvelles", "En préparation", "Prêtes"];
  const next = d.shop ? ["Accepter", "Expédier"] : ["Accepter", "Prête"];
  const toStatus = ["in_progress", "completed"];
  const fresh = d.orders.filter((o) => o.col === 0).length;
  return (
    <section className={`${panel} flex-[3_1_520px]`}>
      {head(<span className="rounded-full bg-[#D7FF08] px-3 py-1 text-xs font-bold">{fresh} nouvelle{fresh > 1 ? "s" : ""}</span>)}
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {cols.map((label, ci) => {
          const items = d.orders.filter((o) => o.col === ci);
          return (
            <div key={label} className="rounded-[20px] bg-[#F4F3EE] p-3">
              <div className="mb-2.5 flex items-center justify-between px-1"><span className="text-sm font-semibold">{label}</span><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${ci === 0 ? "bg-[#D7FF08]" : ci === 1 ? "bg-[#0A0703] text-[#D7FF08]" : "bg-white"}`}>{items.length}</span></div>
              <div className="grid gap-2">
                {items.map((o) => (
                  <div key={o.id} className="rounded-2xl bg-white p-3">
                    <div className="flex justify-between text-xs text-[#6F6B63]"><span className="font-mono font-semibold text-[#0A0703]">{o.ref}</span></div>
                    <div className="mt-1 font-semibold">{o.who}</div>
                    <div className="mt-0.5 line-clamp-2 text-[13px] text-[#5E5A52]">{o.items}</div>
                    <div className="mt-2 flex items-center justify-between gap-2"><span className="text-sm font-semibold">{o.total}</span>
                      {ci < 2 && <form action={updateWorkspaceRequestStatus}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={toStatus[ci]} /><Pending className="h-8 rounded-full bg-[#0A0703] px-3 text-xs font-semibold text-white">{next[ci]}</Pending></form>}
                    </div>
                  </div>
                ))}
                {!items.length && <p className="px-1 py-3 text-center text-xs text-[#A19D94]">Aucune commande</p>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Leads({ d, head }: { d: OverviewData; head: (r?: ReactNode) => ReactNode }) {
  const m = d.module;
  const ACTION = { rental: [updateRentalBookingStatus, "confirmed"], gym: [updateGymRegistrationStatus, "approved"], school: [updateSchoolEnrollmentStatus, "accepted"], request: [updateWorkspaceRequestStatus, "confirmed"] } as const;
  const refused = (s: string) => ["rejected", "cancelled"].includes(s);
  return (
    <section className={`${panel} flex-[3_1_520px]`}>
      {head()}
      <div className="mt-3 overflow-x-auto">
        {d.leads.length ? (
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead><tr className="text-left text-[13px] text-[#6F6B63]">{["Client", m.col ?? "Demande", "Quand", "Statut", ""].map((h, i) => <th key={i} className="px-2 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {d.leads.slice(0, 6).map((l) => {
                const [action, to] = ACTION[l.table];
                return (
                  <tr key={l.id} className="border-t border-[#ECEBE6]">
                    <td className="px-2 py-3"><div className="whitespace-nowrap font-semibold">{l.who}</div><div className="text-xs text-[#6F6B63]">{l.phone}</div></td>
                    <td className="px-2 py-3 text-[#3D3A34]">{l.item}</td>
                    <td className="whitespace-nowrap px-2 py-3 text-[#6F6B63]">{l.when}</td>
                    <td className="px-2 py-3"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${l.pending ? "bg-[#D7FF08]" : refused(l.status) ? "bg-[#F4F3EE] text-[#8C887E]" : "bg-[#0A0703] text-[#D7FF08]"}`}>{l.pending ? "Nouvelle" : refused(l.status) ? "Refusée" : m.done}</span></td>
                    <td className="px-2 py-3 text-right">{l.pending && <form action={action}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value={to} /><Pending className="h-8 whitespace-nowrap rounded-full bg-[#0A0703] px-3 text-xs font-semibold text-white">{m.action}</Pending></form>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">Les demandes envoyées depuis votre page apparaîtront ici.</p>}
      </div>
    </section>
  );
}

function Catalog({ d }: { d: OverviewData }) {
  const ACTIONS: Record<string, [(f: FormData) => Promise<void>, string] | undefined> = {
    business: [setBusinessCatalogItemVisibility, "is_active"], gym: [setGymPlanVisibility, "is_active"], school: [setSchoolProgramVisibility, "is_active"],
    rental: [setRentalVehiclePublished, "is_published"], health: [setHealthcareServiceVisibility, "is_public"],
  };
  const manage = d.mode === "rental" ? "/dashboard/rentals" : d.catalog.some((c) => c.kind === "product") && !d.catalog.some((c) => c.kind === "business") ? "/dashboard/cards" : "/dashboard/modules";
  return (
    <section className="flex min-w-0 flex-[2_1_320px] flex-col rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{d.module.catTitle ?? "Mon catalogue"}</h2><Link href={manage} className="rounded-full bg-[#D7FF08] px-3.5 py-1.5 text-xs font-bold text-[#0A0703]">+ Ajouter</Link></div>
      {d.catalog.length ? d.catalog.map((c) => {
        const act = ACTIONS[c.kind];
        const body = <><span className={`min-w-0 flex-1 ${c.on ? "" : "opacity-45"}`}><span className="block truncate text-sm font-semibold">{c.name}</span><span className="block truncate text-xs text-white/60">{c.price}</span></span></>;
        return act ? (
          <form key={c.id} action={act[0]} className="flex items-center gap-3 border-t border-white/10 py-2.5 first-of-type:border-t-0">
            <input type="hidden" name="id" value={c.id} /><input type="hidden" name={act[1]} value={String(!c.on)} />{c.itemType && <input type="hidden" name="item_type" value={c.itemType} />}
            {body}<Switch on={c.on} label={`Publier ${c.name}`} dark />
          </form>
        ) : (
          <div key={c.id} className="flex items-center gap-3 border-t border-white/10 py-2.5 first-of-type:border-t-0">{body}<span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${c.on ? "bg-[#D7FF08] text-[#0A0703]" : "bg-white/10"}`}>{c.on ? "En ligne" : "Masqué"}</span></div>
        );
      }) : <p className="rounded-2xl bg-white/5 p-4 text-sm text-white/60">Ajoutez vos premiers éléments pour qu’ils apparaissent sur votre page.</p>}
      <p className="mt-auto pt-3 text-xs text-white/50">Désactivé = masqué sur votre page publique.</p>
    </section>
  );
}
