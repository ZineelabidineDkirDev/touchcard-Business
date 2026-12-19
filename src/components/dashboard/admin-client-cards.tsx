"use client";

import { Pager, usePagination } from "@/components/dashboard/pagination";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { EASE } from "@/components/ui/motion";
import { getServiceChoice } from "@/lib/cards/service-choice-registry";
import { CARD_LABELS } from "@/lib/admin/request-status";
import { initialsOf, lookOf } from "@/lib/admin/card-look";
import { waLink } from "@/lib/admin/settings";

type Prospect = {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  activity_sector: string;
  card_type: string;
  status: string;
  client_access_enabled: boolean;
  password_initialized: boolean;
  created_at: string;
  brand_name: string | null;
  reason: string | null;
  project_needs: { selected?: string[] } | string[] | null;
  organization_name: string | null;
  cards: ClientCard[];
  design_status: string | null;
  design_template: string | null;
};
type ClientCard = {
  id: string;
  slug: string;
  full_name: string;
  job_title: string | null;
  company_name: string | null;
  is_published: boolean;
  theme: Record<string, unknown> | null;
  created_at: string;
  links: { id: string; label: string; url: string; kind: string }[];
  views: number;
  month_views?: number;
  nfc_scans: number;
  qr_scans: number;
  clicks: number;
  saves: number;
};

type State = "active" | "pending" | "suspended";
const ST: Record<State, [string, string, string]> = {
  active: ["Actif", "#E9F9EE", "#106B33"],
  pending: ["En attente", "#FFF1E0", "#8A4B00"],
  suspended: ["Suspendu", "#F4F3EE", "#8C887E"],
};
const FILTERS: [State | "all", string][] = [["all", "Tous"], ["active", "Actifs"], ["pending", "En attente"], ["suspended", "Suspendus"]];

/** Actif = espace ouvert et carte publiée ; en attente = activation ou carte à publier ; suspendu = compte annulé. */
function stateOf(c: Prospect): State {
  if (c.status === "cancelled") return "suspended";
  if (c.user_id && c.client_access_enabled && c.cards.some((card) => card.is_published)) return "active";
  return "pending";
}
function moduleOf(c: Prospect) {
  if (c.card_type !== "e-business" && c.card_type !== "service") return "Aucun";
  const first = Array.isArray(c.project_needs) ? c.project_needs[0] : c.project_needs?.selected?.[0];
  if (!first) return "À définir";
  const raw = String(first);
  return getServiceChoice(raw)?.label ?? raw.replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
}
const bizOf = (c: Prospect) => c.organization_name || c.brand_name || c.full_name;
const viewsOf = (c: Prospect) => c.cards.reduce((t, card) => t + card.views, 0);
const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ");

export function AdminClientCards({ prospects }: { prospects: Prospect[] }) {
  const reduce = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const detailRef = useRef<HTMLElement>(null);
  const searched = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("fr");
    return prospects.filter((c) => !q || [c.full_name, c.email, c.phone, c.city, c.brand_name ?? "", c.organization_name ?? ""].some((v) => (v || "").toLocaleLowerCase("fr").includes(q)));
  }, [prospects, search]);
  const filtered = searched.filter((c) => filter === "all" || stateOf(c) === filter);
  const pg = usePagination(filtered.length, filter + "|" + search);
  const selected = prospects.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const allCards = prospects.flatMap((p) => p.cards);
  const published = allCards.filter((c) => c.is_published).length;
  const monthViews = allCards.reduce((t, c) => t + (c.month_views ?? 0), 0);
  const kpis = [
    { label: "Clients actifs", value: prospects.filter((p) => stateOf(p) === "active").length, note: "espaces ouverts", cls: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]" },
    { label: "En attente", value: prospects.filter((p) => stateOf(p) === "pending").length, note: "activation ou carte à publier", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
    { label: "Cartes publiées", value: published, note: `sur ${allCards.length} carte${allCards.length > 1 ? "s" : ""} créée${allCards.length > 1 ? "s" : ""}`, cls: "bg-[#0A0703] border-[#0A0703] text-white" },
    { label: "Visites ce mois", value: fmt(monthViews), note: "scans NFC, QR et liens", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
  ];
  const up = (i: number) => reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: i * 0.06, ease: EASE } };
  const pick = (id: string) => {
    setSelectedId(id);
    if (window.innerWidth < 1100) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };

  return (
    <div className="flex flex-col gap-5">
      <motion.div {...up(0)}>
        <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Portefeuille clients</h1>
        <p className="mt-1.5 text-base text-[#5E5A52]">Tous les espaces clients, leurs cartes NFC et leurs performances.</p>
      </motion.div>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div key={k.label} {...up(1 + i * 0.5)} className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${k.cls}`}>
            <div className="text-sm opacity-70">{k.label}</div>
            <div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{k.value}</div>
            <div className="text-[13px] opacity-60">{k.note}</div>
          </motion.div>
        ))}
      </div>

      <motion.div {...up(2)} className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Filtrer les clients" className="flex w-fit max-w-full flex-wrap gap-1.5 rounded-[24px] border border-[#ECEBE6] bg-white p-1.5 sm:rounded-full">
          {FILTERS.map(([key, label]) => {
            const on = filter === key;
            return <button key={key} type="button" role="tab" aria-selected={on} onClick={() => setFilter(key)} className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-[#0A0703] text-white" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>{label}<span className={`rounded-full px-[7px] py-px text-xs text-[#0A0703] ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{searched.filter((c) => key === "all" || stateOf(c) === key).length}</span></button>;
          })}
        </div>
        <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white px-4 sm:max-w-[300px]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 text-[#6F6B63]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un client" placeholder="Client, e-mail, ville…" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-[#A19D94]" />
        </label>
      </motion.div>

      <div className="flex flex-wrap items-start gap-5">
        <motion.section {...up(2)} className="min-w-0 flex-[999_1_560px] rounded-[28px] border border-[#ECEBE6] bg-white p-3 sm:p-[22px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead><tr className="text-left text-[13px] text-[#6F6B63]">{["Client", "Carte", "Module métier", "Visites", "État"].map((h) => <th key={h} className="px-2 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {pg.slice(filtered).map((client) => {
                  const on = selected?.id === client.id, [label, bg, fg] = ST[stateOf(client)];
                  return (
                    <tr key={client.id} onClick={() => pick(client.id)} tabIndex={0} aria-selected={on} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(client.id); } }}
                      className={`cursor-pointer border-t border-[#ECEBE6] outline-none transition-colors focus-visible:bg-[#FAFAF7] ${on ? "bg-[#FBFFE6]" : "hover:bg-[#FAFAF7]"}`}>
                      <td className="px-2 py-3"><div className="flex items-center gap-2.5">
                        <span className={`inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full text-xs font-bold ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{initialsOf(bizOf(client))}</span>
                        <span className="min-w-0"><span className="block whitespace-nowrap font-semibold">{bizOf(client)}</span><span className="block whitespace-nowrap text-xs text-[#6F6B63]">{[client.full_name, client.city].filter(Boolean).join(" · ")}</span></span>
                      </div></td>
                      <td className="px-2 py-3"><span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="h-3.5 w-[22px] rounded-[3px] shadow-[inset_0_0_0_1px_rgba(10,7,3,.2)]" style={{ background: lookOf(client.card_type).bg }} />{CARD_LABELS[client.card_type] ?? client.card_type}</span></td>
                      <td className="px-2 py-3 text-[#3D3A34]"><span className="block max-w-[190px] truncate" title={moduleOf(client)}>{moduleOf(client)}</span></td>
                      <td className="whitespace-nowrap px-2 py-3 font-semibold">{client.cards.length ? fmt(viewsOf(client)) : "—"}</td>
                      <td className="px-2 py-3"><span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: bg, color: fg }}>{label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!filtered.length && <p className="mx-2 my-[18px] text-sm text-[#6F6B63]">{prospects.length ? "Aucun client ne correspond à cette recherche." : "Aucun client validé pour le moment. Les espaces créés depuis « Demandes clients » apparaîtront ici."}</p>}
            <Pager state={pg} label="clients" />
          </div>
        </motion.section>

        <AnimatePresence mode="wait">
          {selected && (
            <motion.aside key={selected.id} ref={detailRef} aria-label="Fiche client"
              initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: 16 }} transition={{ duration: 0.45, ease: EASE }}
              className="flex min-w-0 flex-[1_1_340px] scroll-mt-4 flex-col gap-4 rounded-[28px] border-2 border-[#0A0703] bg-white p-5 sm:p-[22px]">
              <ClientDetail client={selected} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ClientDetail({ client }: { client: Prospect }) {
  const state = stateOf(client);
  const [label, bg, fg] = ST[state];
  const look = lookOf(client.card_type);
  const card = client.cards.find((c) => c.is_published) ?? client.cards[0] ?? null;
  const live = Boolean(card && client.client_access_enabled);
  const sum = (k: "views" | "nfc_scans" | "qr_scans" | "clicks") => client.cards.reduce((t, c) => t + c[k], 0);
  const stats: [string, number][] = [["Visites", sum("views")], ["NFC", sum("nfc_scans")], ["QR", sum("qr_scans")], ["Clics", sum("clicks")]];
  const since = new Date(client.created_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const pub = card?.is_published ? ["Carte publiée", "#1FA855", "#106B33"] : card ? ["Carte en brouillon", "#C9C6BD", "#6F6B63"] : ["Carte non créée", "#C9C6BD", "#6F6B63"];
  const first = client.full_name.split(/\s+/)[0] || client.full_name;
  const ghost = "inline-flex h-12 items-center justify-center rounded-full border-[1.5px] border-[#E2E0D8] text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]";

  return (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0"><div className="text-xs text-[#6F6B63]">Client depuis {since}</div><h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{bizOf(client)}</h2></div>
        <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: bg, color: fg }}>{label}</span>
      </div>

      <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3.5 sm:grid-cols-[140px_minmax(0,1fr)]">
        <div className="flex aspect-[1.586] flex-col justify-between rounded-[14px] p-3" style={{ background: look.bg, color: look.fg, boxShadow: look.shadow }}><img src={look.logo} alt="" className="h-5 w-5" /><span className="truncate text-[11px] font-semibold">{card?.full_name || client.full_name}</span></div>
        <div className="grid min-w-0 gap-0.5 text-[13px]">
          <span className="text-[15px] font-semibold">{CARD_LABELS[client.card_type] ?? client.card_type}</span>
          <span className="truncate text-[#5E5A52]">{card ? `/p/${card.slug}` : "Lien public à venir"}</span>
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: pub[2] }}><span className="h-2 w-2 rounded-full" style={{ background: pub[1] }} />{pub[0]}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {stats.map(([l, v], j) => (
          <div key={l} className={`rounded-2xl px-1.5 py-3 text-center ${j === 0 ? "bg-[#0A0703] text-[#D7FF08]" : "bg-[#F4F3EE] text-[#0A0703]"}`}>
            <div className="text-[22px] font-semibold tracking-[-0.02em]">{live ? fmt(v) : "—"}</div><div className="text-[11px] opacity-70">{l}</div>
          </div>
        ))}
      </div>

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-sm">
        <dt className="text-[#6F6B63]">Contact</dt><dd className="font-medium">{client.full_name}{client.phone ? ` · ${client.phone}` : ""}</dd>
        <dt className="text-[#6F6B63]">E-mail</dt><dd className="font-medium [overflow-wrap:anywhere]">{client.email}</dd>
        <dt className="text-[#6F6B63]">Ville</dt><dd className="font-medium">{client.city || "—"}</dd>
        <dt className="text-[#6F6B63]">Compte</dt><dd className="font-medium">{!client.user_id ? "Aucun compte lié" : !client.password_initialized ? "Mot de passe provisoire" : client.client_access_enabled ? "Accès ouvert" : "Accès à ouvrir"}</dd>
      </dl>

      <div className="rounded-2xl bg-[#F4F3EE] p-3.5">
        <div className="text-xs font-bold tracking-[.12em] text-[#6F6B63]">MODULE MÉTIER ACTIF</div>
        <div className="mt-1.5 text-[15px] font-semibold">{moduleOf(client)}</div>
        <div className="mt-0.5 text-[13px] text-[#5E5A52]">{[client.brand_name, client.activity_sector].filter(Boolean).join(" · ") || "Secteur non renseigné"}</div>
      </div>

      <div className="grid gap-2">
        {client.user_id && client.status !== "cancelled"
          ? <Link href={`/dashboard/prospects/${client.id}/preview`} className="inline-flex h-12 items-center justify-center rounded-full bg-[#0A0703] text-sm font-semibold text-white transition hover:-translate-y-0.5">Voir l’espace client ↗</Link>
          : null}
        <div className="grid grid-cols-2 gap-2">
          {card?.is_published
            ? <a href={`/p/${card.slug}`} target="_blank" rel="noopener noreferrer" className={ghost}>Page publique ↗</a>
            : <span aria-disabled="true" className={`${ghost} cursor-not-allowed opacity-50 hover:translate-y-0 hover:border-[#E2E0D8]`}>Page publique ↗</span>}
          <Link href={`/dashboard/prospects?sel=${client.id}`} className={ghost}>Ouvrir la demande</Link>
        </div>
        {client.phone && (
          <a href={waLink(client.phone, `Bonjour ${first}, c’est l’équipe TouchCard Business.`)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-semibold text-white transition hover:-translate-y-0.5">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" /></svg>
            Écrire au client sur WhatsApp
          </a>
        )}
      </div>
    </>
  );
}
