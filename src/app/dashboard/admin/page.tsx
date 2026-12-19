import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { adminStatusKey, CARD_LABELS, cardQuantity, formatDh, orderAmount, isValidatedKey, setupLabel, type AdminStatusKey } from "@/lib/admin/request-status";
import { delayLabel, getAdminSettings } from "@/lib/admin/settings";
import { initialsOf, lookOf } from "@/lib/admin/card-look";
import { whatsappLink } from "@/lib/requests/format";
import { WhatsAppIcon } from "@/components/dashboard/request-card";
import { currentSiteUrl } from "@/lib/site-url";
import { findMoroccoCity, MOROCCO_PATH, MOROCCO_VIEWBOX } from "@/lib/admin/morocco-map";
import { ConversionDonut, type DonutRate, type DonutSegment } from "@/components/dashboard/conversion-donut";
import { AdminTitle, Panel, adminBtnGhost, adminBtnInk, adminField } from "@/components/dashboard/admin-ui";

type Prospect = {
  id: string; full_name: string; city: string | null; status: string; card_type: string; created_at: string; activity_sector: string | null;
  payment_status?: string | null; paid_at?: string | null; client_access_enabled?: boolean | null;
  password_initialized?: boolean | null; payment_requested_at?: string | null; phone?: string | null; email?: string | null; quantity?: number | null;
};

const PIPELINE: [AdminStatusKey, string, string, string][] = [
  ["new", "Nouvelles", "#D7FF08", "#0A0703"], ["pay", "Attente paiement", "#FFF1E0", "#8A4B00"], ["paid", "Payées à valider", "#0A0703", "#D7FF08"],
  ["setup", "Accès à finaliser", "#FFF8C2", "#5C4A00"], ["live", "Espaces activés", "#E9F9EE", "#106B33"], ["fix", "À corriger", "#EEF2FF", "#0135B4"], ["no", "Refusées", "#F4F3EE", "#8C887E"],
];
const BADGE: Record<AdminStatusKey, string> = { new: "Nouvelle", pay: "Attente paiement", paid: "Payée · à valider", setup: "Accès à finaliser", live: "Espace activé", fix: "À corriger", no: "Refusée" };

const PERIODS = { "30j": { label: "30 jours", long: "30 derniers jours" }, "6m": { label: "6 mois", long: "6 derniers mois" }, "12m": { label: "12 mois", long: "12 derniers mois" } } as const;
type PeriodKey = keyof typeof PERIODS;

/** Tranches du graphique : 6 × 5 jours, 6 mois ou 12 mois. */
function buckets(period: PeriodKey, now: Date) {
  if (period === "30j") {
    return Array.from({ length: 6 }, (_, i) => {
      const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 29 + i * 5);
      const end = new Date(start); end.setDate(start.getDate() + 5);
      return { start, end, label: start.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) };
    });
  }
  const count = period === "6m" ? 6 : 12;
  return Array.from({ length: count }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    return { start, end, label: start.toLocaleDateString("fr-FR", { month: "short" }) };
  });
}

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ period?: string; card?: string; city?: string; sector?: string }> }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const filters = await searchParams;
  const period: PeriodKey = filters.period && filters.period in PERIODS ? (filters.period as PeriodKey) : "6m";
  const [{ data, error }, settings] = await Promise.all([
    supabase.from("prospect_requests").select("*").order("created_at", { ascending: false }),
    getAdminSettings(supabase),
  ]);
  const prospects = (data ?? []) as Prospect[];
  const sectorsOf = (p: Prospect) => (p.activity_sector ?? "").split(",").map((v) => v.trim()).filter(Boolean);
  const allCities = [...new Set(prospects.map((p) => (p.city || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const allSectors = [...new Set(prospects.flatMap(sectorsOf))].sort((a, b) => a.localeCompare(b, "fr"));

  const scoped = prospects.filter((p) => (!filters.card || p.card_type === filters.card)
    && (!filters.city || (p.city || "").trim() === filters.city)
    && (!filters.sector || sectorsOf(p).includes(filters.sector)));
  const filtered = Boolean(filters.card || filters.city || filters.sector);

  const now = new Date();
  const bars = buckets(period, now);
  const periodStart = bars[0].start;
  const inPeriod = scoped.filter((p) => new Date(p.created_at) >= periodStart);
  const isPaid = (p: Prospect) => p.payment_status === "paid" || isValidatedKey(adminStatusKey(p));
  const paidDate = (p: Prospect) => new Date(p.paid_at ?? p.created_at);
  const price = (p: Prospect) => orderAmount(settings.prices[p.card_type], cardQuantity(p), settings.extraCardPrice);
  const paidInPeriod = scoped.filter((p) => isPaid(p) && paidDate(p) >= periodStart);
  const cash = paidInPeriod.reduce((t, p) => t + price(p), 0);
  const key = (k: AdminStatusKey, list = scoped) => list.filter((p) => adminStatusKey(p) === k).length;
  const inProgress = key("new", inPeriod) + key("pay", inPeriod) + key("paid", inPeriod);
  const validated = key("setup", inPeriod) + key("live", inPeriod);
  const activeClients = scoped.filter((p) => p.client_access_enabled).length;

  const chart = bars.map((b) => inPeriod.filter((p) => { const d = new Date(p.created_at); return d >= b.start && d < b.end; }).length);
  const maxChart = Math.max(1, ...chart);

  const countBy = (values: string[]) => { const m = new Map<string, number>(); values.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const allCityCounts = countBy(inPeriod.map((p) => (p.city || "Non renseignée").trim()));
  const cities = allCityCounts.slice(0, 6);
  // Points de la carte : villes reconnues, regroupées (« Casa » et « Casablanca » = un seul point).
  const mapPoints = [...allCityCounts.reduce((m, [c, n]) => { const city = findMoroccoCity(c); if (city) { const cur = m.get(city.name); m.set(city.name, { ...city, n: (cur?.n ?? 0) + n, raw: cur?.raw ?? c }); } return m; }, new Map<string, { name: string; x: number; y: number; n: number; raw: string }>()).values()].sort((a, b) => b.n - a.n);
  const offMap = allCityCounts.filter(([c]) => !findMoroccoCity(c)).reduce((t, [, n]) => t + n, 0);
  const maxPoint = Math.max(1, ...mapPoints.map((pt) => pt.n));
  const sectors = countBy(inPeriod.flatMap(sectorsOf)).slice(0, 5);
  const sales = Object.keys(CARD_LABELS).map((type) => {
    const list = paidInPeriod.filter((p) => p.card_type === type);
    return { type, label: CARD_LABELS[type], n: list.length, cash: list.reduce((t, p) => t + price(p), 0) };
  });
  const maxSales = Math.max(1, ...sales.map((s) => s.n));
  const pendingList = scoped.filter((p) => adminStatusKey(p) === "pay");
  const pendingCount = pendingList.length;
  const pendingCash = pendingList.reduce((t, p) => t + price(p), 0);
  // Entonnoir : sur les demandes de la période, combien ont payé, combien ont un espace activé.
  // Anneau : chaque demande de la période dans une seule étape (les parts font le total).
  const funnelSegments: DonutSegment[] = [
    { key: "live", label: "Accès ouvert", n: key("live", inPeriod), color: "#D7FF08" },
    { key: "setup", label: "Espace créé, accès à ouvrir", n: key("setup", inPeriod), color: "#0A0703" },
    { key: "paid", label: "Payée, espace à créer", n: key("paid", inPeriod), color: "#0135B4" },
    { key: "wait", label: "En attente de paiement", n: key("new", inPeriod) + key("pay", inPeriod) + key("fix", inPeriod), color: "#A19D94" },
    { key: "no", label: "Refusée ou annulée", n: key("no", inPeriod), color: "#E2E0D8" },
  ];
  const rateOf = (n: number) => (inPeriod.length ? Math.round((n / inPeriod.length) * 100) : 0);
  const funnelRates: DonutRate[] = [
    { label: "Paiement reçu", pct: rateOf(inPeriod.filter(isPaid).length) },
    { label: "Espace créé", pct: rateOf(validated) },
    { label: "Accès ouvert", pct: rateOf(key("live", inPeriod)) },
  ];
  // Jours de la semaine (heure du Maroc), du lundi au dimanche.
  const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const dayIndex = (iso: string) => DAYS.indexOf(new Date(iso).toLocaleDateString("fr-FR", { weekday: "short", timeZone: "Africa/Casablanca" }).replace(".", "").replace(/^./, (c) => c.toUpperCase()).slice(0, 3));
  const weekdays = DAYS.map((_, i) => inPeriod.filter((p) => dayIndex(p.created_at) === i).length);
  const maxDay = Math.max(1, ...weekdays);
  const topDay = weekdays.indexOf(Math.max(...weekdays));

  // « À faire maintenant » : une ligne par demande qui attend une action de l'équipe (sans tenir compte des filtres).
  const remindMs = settings.remindAfterHours * 3600_000;
  const ageDays = (iso: string) => Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  const since = (iso: string) => { const d = ageDays(iso); return d <= 0 ? "aujourd’hui" : d === 1 ? "depuis hier" : `depuis ${d} j`; };
  const origin = await currentSiteUrl();
  const first = (p: Prospect) => p.full_name.split(/\s+/)[0] || p.full_name;
  const ref = (p: Prospect) => `TC-${p.id.slice(0, 8).toUpperCase()}`;
  const offer = (p: Prospect) => `${CARD_LABELS[p.card_type] ?? p.card_type} : ${formatDh(price(p))}`;
  // Message WhatsApp prêt à envoyer pour chaque action (le numéro du client est déjà rempli).
  const waFor = (p: Prospect, k: AdminStatusKey) => {
    if (!p.phone) return null;
    const text = k === "new" ? `Bonjour ${first(p)}, merci pour votre demande TouchCard Business (${ref(p)}). Carte ${offer(p)}. Voici les informations pour régler : `
      : k === "pay" ? `Bonjour ${first(p)}, petit rappel pour le paiement de votre carte ${offer(p)} (${ref(p)}). Dès réception, nous validons votre demande et créons votre espace.`
      : k === "setup" && !p.password_initialized ? `Bonjour ${first(p)}, votre espace TouchCard Business est prêt. Connectez-vous sur ${origin}/login${p.email ? ` avec ${p.email}` : ""} et votre mot de passe provisoire, puis choisissez votre mot de passe.`
      : null;
    return text ? whatsappLink(p.phone, text) : null;
  };
  const todo = prospects.flatMap((p) => {
    const k = adminStatusKey(p);
    if (k === "paid") return [{ p, rank: 0, action: "Valider et créer l’espace", note: `Payée ${since(p.paid_at ?? p.created_at)}`, ink: true }];
    if (k === "setup" && p.password_initialized) return [{ p, rank: 0, action: "Ouvrir l’accès client", note: "Mot de passe créé", ink: true }];
    if (k === "new") return [{ p, rank: 1, action: "Envoyer le prix", note: `Reçue ${since(p.created_at)}`, ink: false }];
    const sent = p.payment_requested_at;
    if (k === "pay" && remindMs > 0 && sent && now.getTime() - new Date(sent).getTime() > remindMs) return [{ p, rank: 2, action: "Relancer le paiement", note: `Lien envoyé ${since(sent)}`, ink: false }];
    if (k === "setup" && ageDays(p.created_at) >= 2) return [{ p, rank: 3, action: "Relancer : mot de passe à créer", note: "Le client ne s’est pas connecté", ink: false }];
    return [];
  }).map((t) => ({ ...t, wa: waFor(t.p, adminStatusKey(t.p)) })).sort((a, b) => a.rank - b.rank || +new Date(a.p.created_at) - +new Date(b.p.created_at));
  const urgent = todo.filter((t) => t.rank === 0).length;

  const qs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ period, card: filters.card, city: filters.city, sector: filters.sector, ...extra }).forEach(([k, v]) => { if (v) p.set(k, v); });
    return `/dashboard/admin?${p.toString()}`;
  };
  const kpis = [
    { label: "Chiffre encaissé", value: formatDh(cash), note: PERIODS[period].long, cls: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]" },
    { label: "Demandes reçues", value: inPeriod.length, note: `${inProgress} en cours de traitement`, cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
    { label: "Clients actifs", value: activeClients, note: "espaces activés", cls: "bg-[#0A0703] border-[#0A0703] text-white" },
    { label: "Taux de validation", value: inPeriod.length ? `${Math.round((validated / inPeriod.length) * 100)} %` : "0 %", note: "demandes payées et validées", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
  ];
  const BarRow = ({ label, n, max, lime }: { label: string; n: number; max: number; lime?: boolean }) => (
    <div>
      <div className="mb-1.5 flex justify-between gap-2.5 text-sm"><span className="min-w-0 truncate font-medium text-[#3D3A34]">{label}</span><strong>{n}</strong></div>
      <div className="h-2 overflow-hidden rounded-full bg-[#F4F3EE]"><div className={`h-full rounded-full ${lime ? "bg-[#D7FF08] shadow-[inset_0_0_0_1px_rgba(10,7,3,.15)]" : "bg-[#0A0703]"}`} style={{ width: `${(n / max) * 100}%` }} /></div>
    </div>
  );
  const empty = (text: string) => <p className="rounded-[20px] bg-[#F4F3EE] p-6 text-center text-sm text-[#6F6B63]">{text}</p>;

  return (
    <div className="flex flex-col gap-5">
      <AdminTitle title="Statistiques" text="Demandes, paiements, cartes et activité de la plateforme, en un coup d’œil."
        action={
          <div role="tablist" aria-label="Période" className="flex gap-1.5 rounded-full border border-[#ECEBE6] bg-white p-1.5">
            {(Object.keys(PERIODS) as PeriodKey[]).map((k) => (
              <Link key={k} href={qs({ period: k })} role="tab" aria-selected={period === k} scroll={false}
                className={`inline-flex h-9 items-center rounded-full px-4 text-[13px] font-semibold transition-colors ${period === k ? "bg-[#0A0703] text-white" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>{PERIODS[k].label}</Link>
            ))}
          </div>
        } />

      <section aria-labelledby="todo-title" className="rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-[22px]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="todo-title" className="text-lg font-semibold tracking-[-0.02em]">À faire maintenant</h2>
            <p className="mt-1 text-sm text-white/60">{todo.length ? `${todo.length} demande${todo.length > 1 ? "s" : ""} attend${todo.length > 1 ? "ent" : ""} une action de votre part.` : "Rien en attente : toutes les demandes sont à jour."}</p>
          </div>
          {urgent > 0 && <span className="whitespace-nowrap rounded-full bg-[#D7FF08] px-3 py-1 text-xs font-bold text-[#0A0703]">{urgent} prioritaire{urgent > 1 ? "s" : ""}</span>}
        </div>
        {todo.length > 0 && (
          <ul className="mt-4 grid grid-cols-1 gap-2 lg:grid-cols-2">
            {todo.slice(0, 6).map(({ p, action, note, ink, wa }) => (
              <li key={p.id} className="flex min-w-0 items-center gap-2">
                <Link href={`/dashboard/prospects?sel=${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-[20px] bg-white/[.07] p-3 transition-colors hover:bg-white/[.12]">
                  <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white/10 text-xs font-bold">{initialsOf(p.full_name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{p.full_name}</span>
                    <span className="block truncate text-xs text-white/55">{[CARD_LABELS[p.card_type], note].filter(Boolean).join(" · ")}</span>
                    <span className={`mt-2 inline-block rounded-full px-3 py-1.5 text-xs font-bold sm:hidden ${ink ? "bg-[#D7FF08] text-[#0A0703]" : "bg-white/15 text-white"}`}>{action} →</span>
                  </span>
                  <span className={`hidden flex-none whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold sm:inline-block ${ink ? "bg-[#D7FF08] text-[#0A0703]" : "bg-white/15 text-white"}`}>{action}</span>
                </Link>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Écrire à ${p.full_name} sur WhatsApp`} className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#25D366] text-white transition hover:-translate-y-0.5"><WhatsAppIcon /></a>}
              </li>
            ))}
          </ul>
        )}
        {todo.length > 6 && <Link href="/dashboard/prospects" className="mt-3 inline-block text-sm font-semibold text-[#D7FF08] hover:underline">Voir les {todo.length - 6} autres →</Link>}
      </section>

      <form method="get" className="grid grid-cols-2 items-end gap-3 rounded-[28px] border border-[#ECEBE6] bg-white p-4 sm:grid-cols-2 sm:p-[18px] xl:grid-cols-[1fr_1fr_1fr_auto]">
        <input type="hidden" name="period" value={period} />
        <label className="col-span-2 grid gap-1.5 text-xs font-semibold text-[#5E5A52] xl:col-span-1">Type de carte
          <select name="card" defaultValue={filters.card ?? ""} className={adminField}><option value="">Toutes les cartes</option>{Object.entries(CARD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#5E5A52]">Ville
          <select name="city" defaultValue={filters.city ?? ""} className={adminField}><option value="">Toutes les villes</option>{allCities.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#5E5A52]">Secteur
          <select name="sector" defaultValue={filters.sector ?? ""} className={adminField}><option value="">Tous les secteurs</option>{allSectors.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        </label>
        <div className="col-span-2 flex gap-2 xl:col-span-1"><button className={`${adminBtnInk} flex-1 xl:min-w-[140px]`}>Appliquer</button>{filtered && <Link href={`/dashboard/admin?period=${period}`} className={adminBtnGhost}>Effacer</Link>}</div>
      </form>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${k.cls}`}>
            <div className="text-sm opacity-70">{k.label}</div>
            <div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{k.value}</div>
            <div className="text-[13px] opacity-60">{k.note}</div>
          </div>
        ))}
      </div>

      <Panel title="Parcours des demandes" text="Où en est chaque demande, du formulaire à l’espace activé.">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-7">
          {PIPELINE.map(([k, label, bg, fg]) => (
            <Link key={k} href={k === "pay" ? "/dashboard/payments" : `/dashboard/prospects?filter=${k === "no" ? "all" : k}`} className="rounded-[20px] p-3.5 transition hover:-translate-y-[3px] sm:p-4" style={{ background: bg, color: fg }}>
              <div className="text-[13px] font-semibold opacity-85">{label}</div><div className="mt-1 text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em]">{key(k)}</div>
            </Link>
          ))}
        </div>
      </Panel>

      <div className="flex flex-wrap items-stretch gap-5">
        <section className="flex min-w-0 flex-[3_1_520px] flex-col rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-[22px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-lg font-semibold tracking-[-0.02em]">Évolution</h2><p className="mt-1 text-sm text-[#6F6B63]">Demandes reçues et chiffre encaissé · {PERIODS[period].long}</p></div>
            <div className="flex gap-3.5 text-xs text-[#5E5A52]">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-[#0A0703]" />Demandes</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-[#D7FF08] shadow-[inset_0_0_0_1px_rgba(10,7,3,.2)]" />Période en cours</span>
            </div>
          </div>
          <div className="mt-[22px] flex min-h-[230px] flex-1 items-end gap-2 border-b border-[#ECEBE6] px-1 sm:gap-3">
            {chart.map((v, i) => {
              const last = i === chart.length - 1;
              return (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-xs font-semibold text-[#5E5A52]">{v}</span>
                  <div className={`w-full max-w-14 rounded-t-[10px] ${last ? "bg-[#D7FF08] shadow-[inset_0_0_0_1px_rgba(10,7,3,.15)]" : "bg-[#0A0703]"}`} style={{ height: `${Math.max(v ? 8 : 2, (v / maxChart) * 100)}%` }} />
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 px-1 pt-2 sm:gap-3">{bars.map((b, i) => <span key={i} className="flex-1 text-center text-xs capitalize text-[#A19D94]">{b.label}</span>)}</div>
          <div className="mt-[18px] grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#F4F3EE] p-3.5"><div className="text-xs text-[#6F6B63]">Demandes</div><div className="mt-0.5 text-[22px] font-semibold">{inPeriod.length}</div></div>
            <div className="rounded-2xl bg-[#F4F3EE] p-3.5"><div className="text-xs text-[#6F6B63]">Encaissé</div><div className="mt-0.5 text-[22px] font-semibold">{formatDh(cash)}</div></div>
            <div className="rounded-2xl bg-[#0A0703] p-3.5 text-white"><div className="text-xs text-white/60">Délai de création annoncé</div><div className="mt-0.5 text-[22px] font-semibold text-[#D7FF08]">{delayLabel(settings.creationDelayHours)}</div></div>
          </div>
          <div className="mt-[18px] rounded-[22px] border border-[#ECEBE6] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"><h3 className="text-[15px] font-semibold">Entonnoir de conversion</h3><span className="text-xs text-[#6F6B63]">{inPeriod.length} demande{inPeriod.length > 1 ? "s" : ""} reçue{inPeriod.length > 1 ? "s" : ""}, de la demande à l’espace activé</span></div>
            <div className="mt-4"><ConversionDonut segments={funnelSegments} total={inPeriod.length} rates={funnelRates} /></div>
          </div>
        </section>

        <Panel title="Répartition au Maroc" text="Demandes par ville · touchez un point pour filtrer." className="flex-[2_1_340px]">
          <div className="relative mb-4 rounded-[22px] bg-[#F4F3EE] p-3">
            <svg viewBox={MOROCCO_VIEWBOX} role="img" aria-label={"Carte du Maroc : " + (mapPoints.length ? mapPoints.map((pt) => pt.name + " " + pt.n).join(", ") : "aucune demande localisée")} className="mx-auto block h-[220px] w-auto max-w-full sm:h-[300px]">
              <path d={MOROCCO_PATH} fill="#FFFFFF" stroke="#0A0703" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
              {[...mapPoints].reverse().map((pt) => {
                const r = 16 + 40 * Math.sqrt(pt.n / maxPoint);
                const top = pt === mapPoints[0];
                return (
                  <a key={pt.name} href={qs({ city: pt.raw })} aria-label={`${pt.name} : ${pt.n} demande${pt.n > 1 ? "s" : ""}`}>
                    <title>{`${pt.name} · ${pt.n} demande${pt.n > 1 ? "s" : ""}`}</title>
                    <circle cx={pt.x} cy={pt.y} r={r} fill={top ? "#D7FF08" : "#0A0703"} fillOpacity={top ? 1 : 0.85} stroke={top ? "#0A0703" : "#FFFFFF"} strokeWidth={2} vectorEffect="non-scaling-stroke" />
                  </a>
                );
              })}
              {mapPoints[0] && (() => { const pt = mapPoints[0]; const r = 56; const left = pt.x > 620; return <text x={left ? pt.x - r - 12 : pt.x + r + 12} y={pt.y + 12} textAnchor={left ? "end" : "start"} fontSize={38} fontWeight={700} fill="#0A0703" stroke="#FFFFFF" strokeWidth={9} paintOrder="stroke">{pt.name} · {pt.n}</text>; })()}
            </svg>
            {offMap > 0 && <p className="mt-2 text-center text-xs text-[#6F6B63]">{offMap} demande{offMap > 1 ? "s" : ""} sans ville reconnue sur la carte</p>}
          </div>
          {cities.length ? <div className="grid gap-4">{cities.map(([c, n]) => <BarRow key={c} label={c} n={n} max={cities[0][1]} />)}</div> : empty("Aucune ville sur cette période.")}
        </Panel>
      </div>

      <div className="flex flex-wrap items-stretch gap-5">
        <Panel title="Ventes par carte" text="Offres choisies et chiffre encaissé." className="flex flex-[1_1_340px] flex-col">
          <div className="grid gap-3">
            {sales.map((s) => {
              const look = lookOf(s.type);
              return (
                <div key={s.type} className="grid grid-cols-[54px_minmax(0,1fr)_auto] items-center gap-3.5">
                  <div className="flex aspect-[1.586] items-end rounded-[7px] p-[5px]" style={{ background: look.bg, boxShadow: look.shadow }}><img src={look.logo} alt="" className="h-3 w-3" /></div>
                  <div><div className="text-[15px] font-semibold">{s.label}</div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F4F3EE]"><div className="h-full rounded-full bg-[#0A0703]" style={{ width: `${(s.n / maxSales) * 100}%` }} /></div></div>
                  <div className="text-right"><div className="font-semibold">{s.n} vente{s.n > 1 ? "s" : ""}</div><div className="text-xs text-[#6F6B63]">{formatDh(s.cash)}</div></div>
                </div>
              );
            })}
          </div>
          <div className="min-h-6 flex-1" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#F4F3EE] p-3.5"><div className="text-xs text-[#6F6B63]">Panier moyen</div><div className="mt-0.5 text-[20px] font-semibold">{formatDh(paidInPeriod.length ? Math.round(cash / paidInPeriod.length) : 0)}</div></div>
            <div className="rounded-2xl bg-[#FFF1E0] p-3.5 text-[#8A4B00]"><div className="text-xs">À encaisser</div><div className="mt-0.5 text-[20px] font-semibold">{formatDh(pendingCash)}</div><div className="text-[11px]">{pendingCount} demande{pendingCount > 1 ? "s" : ""}</div></div>
          </div>
        </Panel>

        <Panel title="Secteurs d’activité" text="Métiers les plus demandés." className="flex flex-[1_1_340px] flex-col">
          {sectors.length ? <div className="grid gap-4">{sectors.map(([s, n]) => <BarRow key={s} label={s} n={n} max={sectors[0][1]} lime />)}</div> : empty("Aucun secteur renseigné sur cette période.")}
          <div className="min-h-6 flex-1" />
          <div className="border-t border-[#ECEBE6] pt-5">
            <div className="flex items-baseline justify-between gap-2"><h3 className="text-[15px] font-semibold">Jours les plus actifs</h3>{inPeriod.length > 0 && <span className="text-xs text-[#6F6B63]">Pic : {DAYS[topDay].toLowerCase()}.</span>}</div>
            <div className="mt-3 flex h-[110px] items-end gap-2">
              {weekdays.map((n, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] font-semibold text-[#5E5A52]">{n}</span>
                  <div className={`w-full rounded-t-[8px] ${i === topDay && n ? "bg-[#D7FF08] shadow-[inset_0_0_0_1px_rgba(10,7,3,.15)]" : "bg-[#0A0703]"}`} style={{ height: `${Math.max(n ? 10 : 3, (n / maxDay) * 100)}%` }} />
                  <span className="text-[11px] text-[#A19D94]">{DAYS[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <section className="min-w-0 flex-[1_1_340px] rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-[22px]">
          <div className="flex items-start justify-between gap-2.5">
            <div><h2 className="text-lg font-semibold tracking-[-0.02em]">Demandes récentes</h2><p className="mt-1 text-sm text-[#6F6B63]">Les cinq dernières.</p></div>
            <Link href="/dashboard/prospects" className="whitespace-nowrap text-sm font-semibold hover:underline">Tout voir →</Link>
          </div>
          <div className="mt-2.5">
            {scoped.slice(0, 5).map((p) => {
              const k = adminStatusKey(p), st = PIPELINE.find(([x]) => x === k)!;
              return (
                <Link key={p.id} href={`/dashboard/prospects?sel=${p.id}`} className="flex items-center justify-between gap-2.5 border-t border-[#ECEBE6] px-1 py-3 transition-colors hover:bg-[#FAFAF7]">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-[#F4F3EE] text-xs font-bold">{initialsOf(p.full_name)}</span>
                    <span className="min-w-0"><span className="block truncate font-semibold">{p.full_name}</span><span className="block truncate text-xs text-[#6F6B63]">{[p.city, CARD_LABELS[p.card_type]].filter(Boolean).join(" · ")}</span></span>
                  </span>
                  <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: st[2], color: st[3] }}>{k === "setup" ? setupLabel(p) : BADGE[k]}</span>
                </Link>
              );
            })}
            {!scoped.length && <p className="py-8 text-center text-sm text-[#A19D94]">Aucune demande pour ces filtres.</p>}
          </div>
        </section>
      </div>
      {error && <p className="text-xs text-[#8A4B00]">Certaines statistiques n’ont pas pu être chargées. Vérifiez les autorisations Supabase.</p>}
    </div>
  );
}
