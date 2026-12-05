"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getServiceChoice } from "@/lib/cards/service-choice-registry";
import { adminStatusKey } from "@/lib/admin/request-status";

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
  nfc_scans: number;
  qr_scans: number;
  clicks: number;
  saves: number;
};
type Props = { prospects: Prospect[] };

const typeLabels: Record<string, string> = { contact: "E-Contact", service: "Personnalisée", "e-business": "E-Business", "google-review": "Avis Google" };
const CARD_LOOK: Record<string, { bg: string; fg: string; logo: string; shadow: string }> = {
  "e-business": { bg: "#1D1A16", fg: "#FFFFFF", logo: "/brand/touchcard-mark-dark.svg", shadow: "inset 0 0 0 1px rgba(255,255,255,.08)" },
  service: { bg: "#D7FF08", fg: "#0A0703", logo: "/brand/touchcard-mark.svg", shadow: "inset 0 0 0 1px rgba(10,7,3,.08)" },
  "google-review": { bg: "#FFFFFF", fg: "#0A0703", logo: "/brand/touchcard-mark.svg", shadow: "inset 0 0 0 1px #E2E0D8" },
  contact: { bg: "#0A0703", fg: "#FFFFFF", logo: "/brand/touchcard-mark-dark.svg", shadow: "none" },
};

function canShowCard(client: Prospect) {
  return Boolean(client.user_id && client.client_access_enabled && ["approved", "in_production", "completed"].includes(client.status));
}
function stateOf(client: Prospect): [string, string, string] {
  if (canShowCard(client)) return ["Espace actif", "#E9F9EE", "#106B33"];
  const key = adminStatusKey(client);
  if (key === "no") return ["Refusé", "#F4F3EE", "#8C887E"];
  if (key === "live") return ["Validé · activation client", "#D7FF08", "#0A0703"];
  if (key === "fix") return ["À corriger", "#EEF2FF", "#0135B4"];
  return ["En cours de demande", "#FFF1E0", "#8A4B00"];
}
function formatDate(value: string) {
  return new Date(value).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

const FILTERS = [["all", "Tous"], ["active", "Actifs"], ["pending", "En attente"], ["blocked", "Refusés"]] as const;

export function AdminClientCards({ prospects }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const isBlocked = (c: Prospect) => ["rejected", "cancelled"].includes(c.status);
  const matches = (c: Prospect, f: string) => f === "all" || (f === "active" && canShowCard(c)) || (f === "pending" && !canShowCard(c) && !isBlocked(c)) || (f === "blocked" && isBlocked(c));
  const searched = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("fr");
    return prospects.filter((c) => !q || [c.full_name, c.email, c.phone, c.city, c.brand_name ?? "", c.organization_name ?? ""].some((v) => (v || "").toLocaleLowerCase("fr").includes(q)));
  }, [prospects, search]);
  const filtered = searched.filter((c) => matches(c, filter));
  const selected = prospects.find((c) => c.id === selectedId) ?? filtered.find(canShowCard) ?? filtered[0] ?? null;
  const activeCount = prospects.filter(canShowCard).length;
  const pendingCount = prospects.filter((p) => !canShowCard(p) && !isBlocked(p)).length;
  const totalCards = prospects.filter(canShowCard).reduce((sum, p) => sum + p.cards.length, 0);
  const totalViews = prospects.filter(canShowCard).reduce((sum, p) => sum + p.cards.reduce((s, c) => s + c.views, 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Portefeuille clients</h1><p className="mt-1.5 text-base text-[#5E5A52]">Comptes clients, cartes NFC, accès et performances, depuis une seule vue.</p></div>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Metric tone="lime" label="Clients actifs" value={activeCount} note="espace ouvert" />
        <Metric label="En attente" value={pendingCount} note="demande ou activation en cours" />
        <Metric tone="ink" label="Cartes digitales" value={totalCards} note="cartes des clients actifs" />
        <Metric label="Visites et scans" value={totalViews} note="sur toutes les cartes" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Filtrer les clients" className="flex w-fit max-w-full flex-wrap gap-1.5 rounded-[24px] border border-[#ECEBE6] bg-white p-1.5 sm:rounded-full">
          {FILTERS.map(([key, label]) => {
            const on = filter === key;
            return <button key={key} type="button" role="tab" aria-selected={on} onClick={() => setFilter(key)} className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-[#0A0703] text-white" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>{label}<span className={`rounded-full px-[7px] py-px text-xs text-[#0A0703] ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{searched.filter((c) => matches(c, key)).length}</span></button>;
          })}
        </div>
        <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white px-4 sm:max-w-[340px]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 text-[#6F6B63]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un client" placeholder="Client, e-mail, ville…" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-[#A19D94]" />
        </label>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section className="min-w-0 flex-[999_1_560px] rounded-[28px] border border-[#ECEBE6] bg-white p-3 sm:p-[22px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead><tr className="text-left text-[13px] text-[#6F6B63]">{["Client", "Carte", "Ville", "Cartes", "État", "Depuis"].map((h) => <th key={h} className="px-2 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {filtered.map((client) => {
                  const on = selected?.id === client.id, [label, bg, fg] = stateOf(client);
                  return (
                    <tr key={client.id} onClick={() => setSelectedId(client.id)} tabIndex={0} aria-selected={on} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedId(client.id); } }}
                      className={`cursor-pointer border-t border-[#ECEBE6] outline-none transition-colors focus-visible:bg-[#FAFAF7] ${on ? "bg-[#FBFFE6]" : "hover:bg-[#FAFAF7]"}`}>
                      <td className="px-2 py-3"><div className="flex items-center gap-2.5">
                        <span className={`inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full text-xs font-bold ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{client.full_name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>
                        <span className="min-w-0"><span className="block whitespace-nowrap font-semibold">{client.full_name}</span><span className="block max-w-[220px] truncate text-xs text-[#6F6B63]">{client.organization_name || client.brand_name || client.email}</span></span>
                      </div></td>
                      <td className="px-2 py-3"><span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="h-3.5 w-[22px] rounded-[3px] shadow-[inset_0_0_0_1px_rgba(10,7,3,.2)]" style={{ background: CARD_LOOK[client.card_type]?.bg ?? "#ECEBE6" }} />{typeLabels[client.card_type] ?? client.card_type}</span></td>
                      <td className="whitespace-nowrap px-2 py-3">{client.city || "—"}</td>
                      <td className="whitespace-nowrap px-2 py-3 font-semibold">{canShowCard(client) ? client.cards.length : "—"}</td>
                      <td className="px-2 py-3"><span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: bg, color: fg }}>{label}</span></td>
                      <td className="whitespace-nowrap px-2 py-3 text-[#6F6B63]">{formatDate(client.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!filtered.length && <p className="mx-2 my-[18px] text-sm text-[#6F6B63]">Aucun client ne correspond à cette recherche.</p>}
          </div>
        </section>

        {selected && <ClientDetail key={selected.id} client={selected} />}
      </div>
    </div>
  );
}

function ClientDetail({ client }: { client: Prospect }) {
  const active = canShowCard(client);
  const [label, bg, fg] = stateOf(client);
  const look = CARD_LOOK[client.card_type] ?? CARD_LOOK.contact;
  const needs = (Array.isArray(client.project_needs) ? client.project_needs : client.project_needs?.selected ?? []).map((n) => getServiceChoice(String(n))?.label ?? String(n)).join(" · ");
  return (
    <aside aria-label="Fiche client" className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 rounded-[28px] border-2 border-[#0A0703] bg-white p-5 sm:p-[22px]">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0"><div className="truncate text-xs text-[#6F6B63]">{client.organization_name || "Organisation non créée"}</div><h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{client.full_name}</h2></div>
        <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: bg, color: fg }}>{label}</span>
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-sm">
        <dt className="text-[#6F6B63]">E-mail</dt><dd className="font-medium [overflow-wrap:anywhere]">{client.email}</dd>
        <dt className="text-[#6F6B63]">Téléphone</dt><dd className="font-medium">{client.phone}</dd>
        <dt className="text-[#6F6B63]">Activité</dt><dd className="font-medium">{[client.brand_name, client.activity_sector].filter(Boolean).join(" · ") || "—"}</dd>
        <dt className="text-[#6F6B63]">Ville</dt><dd className="font-medium">{client.city || "—"}</dd>
        <dt className="text-[#6F6B63]">Compte</dt><dd className="font-medium">{client.user_id ? (client.password_initialized ? "Mot de passe choisi" : "Mot de passe provisoire") : "Aucun compte lié"}</dd>
        <dt className="text-[#6F6B63]">Modèle</dt><dd className="font-medium">{client.design_status ? `${client.design_template ? client.design_template + " · " : ""}${client.design_status === "approved" ? "approuvé" : client.design_status === "pending" ? "en attente" : client.design_status === "rejected" ? "refusé" : "modification demandée"}` : "Aucune demande"}</dd>
      </dl>
      {(client.reason || needs) && (
        <div className="rounded-2xl bg-[#F4F3EE] p-3.5">
          <div className="text-xs font-bold tracking-[.12em] text-[#6F6B63]">PROJET DU CLIENT</div>
          {client.reason && <p className="mt-1.5 text-sm leading-6">{client.reason}</p>}
          {needs && <p className="mt-1.5 text-[13px] text-[#5E5A52]">{needs}</p>}
        </div>
      )}
      {active ? (
        client.cards.length ? client.cards.map((card) => (
          <div key={card.id} className="rounded-[20px] border border-[#ECEBE6] p-3.5">
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-3.5">
              <div className="flex aspect-[1.586] flex-col justify-between rounded-xl p-2.5" style={{ background: look.bg, color: look.fg, boxShadow: look.shadow }}><img src={look.logo} alt="" className="h-[18px] w-[18px]" /><span className="truncate text-[11px] font-semibold">{card.full_name}</span></div>
              <div className="min-w-0"><p className="truncate font-semibold">{card.company_name || card.full_name}</p><p className="truncate text-xs text-[#6F6B63]">/{card.slug}</p><span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${card.is_published ? "bg-[#E9F9EE] text-[#106B33]" : "bg-[#FFF1E0] text-[#8A4B00]"}`}>{card.is_published ? "Publiée" : "Brouillon"}</span></div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">{([["Visites", card.views], ["NFC", card.nfc_scans], ["QR", card.qr_scans], ["Clics", card.clicks]] as const).map(([l, v]) => <div key={l} className="rounded-xl bg-[#F4F3EE] px-2 py-2 text-center"><div className="text-lg font-semibold">{v}</div><div className="text-[11px] text-[#6F6B63]">{l}</div></div>)}</div>
            <p className="mt-2.5 text-xs text-[#6F6B63]">{card.links.length ? `Liens : ${card.links.map((l) => l.label).join(" · ")}` : "Aucun lien configuré."}</p>
            {card.is_published && <a href={`/p/${card.slug}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full border-[1.5px] border-[#E2E0D8] text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]">Voir la page publique ↗</a>}
          </div>
        )) : <p className="rounded-[20px] border border-dashed border-[#E2E0D8] p-5 text-center text-sm text-[#6F6B63]">Espace activé, carte pas encore créée par le client.</p>
      ) : (
        <p className="rounded-[20px] border border-dashed border-[#E2E0D8] p-5 text-center text-sm text-[#6F6B63]">Les cartes et statistiques apparaissent ici une fois l’espace client activé.</p>
      )}
      <div className="grid gap-2">
        {client.user_id && active && <Link href={`/dashboard/prospects/${client.id}/preview`} className="inline-flex h-12 items-center justify-center rounded-full bg-[#0A0703] text-sm font-semibold text-white transition hover:-translate-y-0.5">Voir l’espace client ↗</Link>}
        <Link href={`/dashboard/prospects?sel=${client.id}`} className="inline-flex h-12 items-center justify-center rounded-full border-[1.5px] border-[#E2E0D8] text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]">Ouvrir la demande</Link>
      </div>
    </aside>
  );
}

function Metric({ label, value, note, tone }: { label: string; value: number; note: string; tone?: "lime" | "ink" }) {
  const cls = tone === "lime" ? "bg-[#D7FF08] border-[#D7FF08]" : tone === "ink" ? "bg-[#0A0703] border-[#0A0703] text-white" : "bg-white border-[#ECEBE6]";
  return <div className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${cls}`}><div className="text-sm opacity-70">{label}</div><div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{value}</div><div className="text-[13px] opacity-60">{note}</div></div>;
}
