import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { getServiceChoice } from "@/lib/cards/service-choice-registry";
import MoroccoProspectMap from "@/components/dashboard/morocco-prospect-map";
import { adminStatusKey, CARD_LABELS, CARD_PRICES, formatDh, type AdminStatusKey } from "@/lib/admin/request-status";
import { AdminTitle, Bar, Kpi, KpiGrid, Panel, adminBtnGhost, adminBtnInk, adminField } from "@/components/dashboard/admin-ui";

type Prospect = {
  id: string; full_name: string; city: string | null; status: string; card_type: string; created_at: string; activity_sector: string | null;
  project_needs: { selected?: string[] } | string[] | null; payment_status?: string | null; paid_at?: string | null; client_access_enabled?: boolean | null;
};

const PIPELINE: [AdminStatusKey, string, string, string][] = [
  ["new", "Nouvelles", "#D7FF08", "#0A0703"], ["pay", "Attente paiement", "#FFF1E0", "#8A4B00"], ["paid", "Payées à valider", "#0A0703", "#D7FF08"],
  ["live", "Validées / activées", "#E9F9EE", "#106B33"], ["fix", "À corriger", "#EEF2FF", "#0135B4"], ["no", "Refusées", "#F4F3EE", "#8C887E"],
];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; card?: string; city?: string }> }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const filters = await searchParams;
  const [prospectsResult, orgsResult, cardsResult, linksResult, eventsResult] = await Promise.all([
    supabase.from("prospect_requests").select("*").order("created_at", { ascending: false }),
    supabase.from("organizations").select("id", { count: "exact", head: true }),
    supabase.from("cards").select("id,is_published", { count: "exact" }),
    supabase.from("card_links").select("id", { count: "exact", head: true }),
    supabase.from("card_events").select("id", { count: "exact", head: true }),
  ]);

  const prospects = (prospectsResult.data ?? []) as Prospect[];
  const allCities = [...new Set(prospects.map((p) => (p.city || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const fromDate = filters.from && DATE.test(filters.from) ? filters.from : "";
  const toDate = filters.to && DATE.test(filters.to) ? filters.to : "";
  const list = prospects.filter((p) => {
    const date = p.created_at.slice(0, 10);
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate)
      && (!filters.card || p.card_type === filters.card)
      && (!filters.city || (p.city || "").trim() === filters.city);
  });
  const filtered = list.length !== prospects.length;

  const keyCount = (k: AdminStatusKey) => list.filter((p) => adminStatusKey(p) === k).length;
  const validated = keyCount("live");
  const paidList = list.filter((p) => p.payment_status === "paid" || adminStatusKey(p) === "live");
  const revenue = paidList.reduce((sum, p) => sum + (CARD_PRICES[p.card_type] ?? 0), 0);
  const activeClients = list.filter((p) => p.client_access_enabled).length;
  const cards = cardsResult.data ?? [];
  const totalCards = cardsResult.count ?? cards.length;
  const publishedCards = cards.filter((c) => c.is_published).length;

  const cityCounts = list.reduce<Record<string, number>>((acc, p) => { const c = (p.city || "Non renseignée").trim(); acc[c] = (acc[c] || 0) + 1; return acc; }, {});
  const topCities = Object.entries(cityCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxCity = Math.max(1, ...topCities.map(([, n]) => n));

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - (5 - i), 1));
  const monthValues = months.map((d) => list.filter((p) => { const c = new Date(p.created_at); return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth(); }).length);
  const maxMonth = Math.max(1, ...monthValues);

  const countBy = (values: string[]) => { const m = new Map<string, number>(); values.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const sectors = countBy(list.flatMap((p) => (p.activity_sector ?? "").split(",").map((v) => v.trim()).filter(Boolean)));
  const needs = countBy(list.flatMap((p) => (Array.isArray(p.project_needs) ? p.project_needs : p.project_needs?.selected ?? []).map((n) => String(n).trim()).filter(Boolean).map((n) => getServiceChoice(n)?.label ?? n)));
  const cardTypes = Object.keys(CARD_LABELS).map((type) => ({ type, label: CARD_LABELS[type], count: list.filter((p) => p.card_type === type).length }));
  const maxType = Math.max(1, ...cardTypes.map((t) => t.count));

  return (
    <div className="flex flex-col gap-5">
      <AdminTitle title="Statistiques" text="Pilotage des demandes, des paiements, des cartes et de l’activité de la plateforme."
        action={<Link href="/dashboard/prospects" className={adminBtnInk}>Voir les demandes ↗</Link>} />

      <form method="get" className="grid gap-3 rounded-[28px] border border-[#ECEBE6] bg-white p-4 sm:grid-cols-2 sm:p-[22px] xl:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <label className="text-xs font-semibold text-[#5E5A52]">Du<input type="date" name="from" defaultValue={fromDate} max={toDate || undefined} className={`${adminField} mt-1.5`} /></label>
        <label className="text-xs font-semibold text-[#5E5A52]">Au<input type="date" name="to" defaultValue={toDate} min={fromDate || undefined} className={`${adminField} mt-1.5`} /></label>
        <label className="text-xs font-semibold text-[#5E5A52]">Type de carte
          <select name="card" defaultValue={filters.card ?? ""} className={`${adminField} mt-1.5`}><option value="">Toutes les cartes</option>{Object.entries(CARD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="text-xs font-semibold text-[#5E5A52]">Ville
          <select name="city" defaultValue={filters.city ?? ""} className={`${adminField} mt-1.5`}><option value="">Toutes les villes</option>{allCities.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </label>
        <div className="flex items-end gap-2"><button className={`${adminBtnInk} flex-1`}>Appliquer</button>{filtered && <Link href="/dashboard/admin" className={adminBtnGhost}>Effacer</Link>}</div>
      </form>

      <KpiGrid>
        <Kpi tone="lime" label="Chiffre encaissé" value={formatDh(revenue)} note={`${paidList.length} paiement${paidList.length > 1 ? "s" : ""} reçu${paidList.length > 1 ? "s" : ""}`} />
        <Kpi label="Demandes" value={list.length} note={`${keyCount("new") + keyCount("pay") + keyCount("paid")} en cours de traitement`} />
        <Kpi tone="ink" label="Clients actifs" value={activeClients} note="espaces activés" />
        <Kpi label="Taux de validation" value={list.length ? `${Math.round((validated / list.length) * 100)} %` : "0 %"} note={`${validated} demande${validated > 1 ? "s" : ""} validée${validated > 1 ? "s" : ""}`} />
      </KpiGrid>
      <KpiGrid>
        <Kpi label="Organisations" value={orgsResult.count ?? 0} note="espaces clients créés" />
        <Kpi label="Cartes digitales" value={totalCards} note={`${publishedCards} publiée${publishedCards > 1 ? "s" : ""}`} />
        <Kpi label="Liens de cartes" value={linksResult.count ?? 0} note="liens enregistrés" />
        <Kpi label="Interactions" value={eventsResult.count ?? 0} note="vues, scans et clics" />
      </KpiGrid>

      <Panel title="Parcours des demandes" text="Où en est chaque demande, du formulaire à l’espace activé.">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
          {PIPELINE.map(([k, label, bg, fg]) => (
            <Link key={k} href={`/dashboard/prospects?filter=${k === "no" ? "all" : k}`} className="rounded-[20px] p-4 transition hover:-translate-y-0.5" style={{ background: bg, color: fg }}>
              <div className="text-[13px] font-semibold opacity-80">{label}</div><div className="mt-1 text-[28px] font-semibold tracking-[-0.03em]">{keyCount(k)}</div>
            </Link>
          ))}
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_.9fr]">
        <Panel title="Répartition au Maroc" text="Localisation des demandes par ville." badge={`${list.length} demande${list.length > 1 ? "s" : ""}`}>
          <div className="grid gap-5 lg:grid-cols-[1.1fr_.8fr]">
            <MoroccoProspectMap cities={Object.entries(cityCounts).map(([city, count]) => ({ city, count }))} />
            <div><h3 className="text-sm font-semibold">Villes les plus représentées</h3><div className="mt-4 space-y-4">{topCities.map(([city, count]) => <Bar key={city} label={city} value={count} max={maxCity} />)}{!topCities.length && <p className="text-sm text-[#A19D94]">Aucune ville enregistrée pour le moment.</p>}</div></div>
          </div>
        </Panel>
        <Panel title="Évolution des demandes" text="Demandes reçues sur les 6 derniers mois.">
          <div className="flex h-52 items-end justify-between gap-3 border-b border-[#ECEBE6] px-1">
            {monthValues.map((value, i) => {
              const last = i === monthValues.length - 1;
              return (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-xs font-semibold text-[#5E5A52]">{value}</span>
                  <div className="flex w-full flex-1 items-end"><div className={`w-full rounded-t-[10px] ${last ? "bg-[#D7FF08] shadow-[inset_0_0_0_1px_rgba(10,7,3,.15)]" : "bg-[#0A0703]"}`} style={{ height: `${Math.max(value ? 8 : 2, (value / maxMonth) * 100)}%` }} /></div>
                  <span className="text-xs capitalize text-[#A19D94]">{months[i].toLocaleDateString("fr-FR", { month: "short" })}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-6"><Bar label="Validées" value={validated} max={list.length} tone="lime" suffix={`/ ${list.length}`} /></div>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Secteurs d’activité" text="Domaines déclarés, classés par popularité." badge={`${sectors.length} secteur${sectors.length > 1 ? "s" : ""}`}>
          {sectors.length ? <div className="space-y-4">{sectors.slice(0, 10).map(([s, n], i) => <Bar key={s} label={`${i + 1}. ${s}`} value={n} max={sectors[0][1]} />)}</div> : <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">Aucun secteur renseigné pour cette sélection.</p>}
        </Panel>
        <Panel title="Besoins & fonctionnalités" text="Choix déclarés dans le formulaire de demande." badge={`${needs.length} besoin${needs.length > 1 ? "s" : ""}`}>
          {needs.length ? <div className="space-y-4">{needs.slice(0, 10).map(([s, n], i) => <Bar key={s} label={`${i + 1}. ${s}`} value={n} max={needs[0][1]} tone="lime" />)}</div> : <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">Aucun besoin détaillé pour cette sélection.</p>}
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Demandes par carte" text="Offres choisies et chiffre potentiel.">
          <div className="space-y-5">{cardTypes.map((t) => <Bar key={t.type} label={`${t.label} · ${formatDh(CARD_PRICES[t.type])}`} value={t.count} max={maxType} />)}</div>
        </Panel>
        <Panel title="Demandes récentes" text="Les cinq dernières demandes reçues.">
          <div className="divide-y divide-[#ECEBE6]">
            {list.slice(0, 5).map((p) => {
              const st = PIPELINE.find(([k]) => k === adminStatusKey(p))!;
              return (
                <Link key={p.id} href={`/dashboard/prospects?sel=${p.id}`} className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-[#FAFAF7]">
                  <div className="min-w-0"><p className="truncate font-semibold">{p.full_name}</p><p className="mt-0.5 text-xs text-[#6F6B63]">{[p.city, CARD_LABELS[p.card_type], new Date(p.created_at).toLocaleDateString("fr-FR")].filter(Boolean).join(" · ")}</p></div>
                  <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: st[2], color: st[3] }}>{st[1]}</span>
                </Link>
              );
            })}
            {!list.length && <p className="py-8 text-center text-sm text-[#A19D94]">Aucune demande pour ces filtres.</p>}
          </div>
        </Panel>
      </div>
      {(prospectsResult.error || orgsResult.error || cardsResult.error || linksResult.error || eventsResult.error) && <p className="text-xs text-[#8A4B00]">Certaines statistiques n’ont pas pu être chargées. Vérifiez les autorisations Supabase.</p>}
    </div>
  );
}
