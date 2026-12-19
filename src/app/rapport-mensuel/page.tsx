import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { periodStats, type PeriodStats } from "@/lib/analytics/period-stats";
import { formatDh } from "@/lib/admin/request-status";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Rapport mensuel · TouchCard", robots: { index: false } };

const TZ = "Africa/Casablanca";

/** Minuit (heure du Maroc) du 1er jour du mois donné, en instant UTC. */
function casablancaMonthStart(year: number, month: number) {
  const desired = Date.UTC(year, month - 1, 1);
  let guess = new Date(desired);
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(guess);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    guess = new Date(guess.getTime() + desired - Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute")));
  }
  return guess;
}
const shift = (y: number, m: number, by: number) => { const d = new Date(Date.UTC(y, m - 1 + by, 1)); return [d.getUTCFullYear(), d.getUTCMonth() + 1] as const; };
const key = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
// Sur téléphone, en-têtes courts (« nov. 26 ») pour que les colonnes ne se collent pas.
const shortMonth = (y: number, m: number) => new Intl.DateTimeFormat("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
const monthLabel = (y: number, m: number) => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
function evolution(now: number, before: number) {
  if (!before) return now ? "nouveau" : "—";
  const d = Math.round(((now - before) / before) * 100);
  return `${d > 0 ? "+" : ""}${d} %`;
}

export default function MonthlyReportPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  return <Suspense fallback={<div className="min-h-screen bg-white" />}><Report searchParams={searchParams} /></Suspense>;
}

async function Report({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await connection();
  const { m } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (isPlatformSuperAdmin(user.email)) redirect("/dashboard/admin");
  const { data: membership } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
  const orgId = membership?.organization_id as string | undefined;
  if (!orgId) notFound();
  const { data: organization } = await supabase.from("organizations").select("name,workspace_config").eq("id", orgId).maybeSingle();
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[] };
  if (config.version && !config.modules?.includes("analytics")) notFound();

  // Mois demandé (par défaut : le mois en cours, heure du Maroc).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(new Date()).split("-").map(Number);
  const match = /^(\d{4})-(\d{2})$/.exec(m ?? "");
  let [year, month] = match ? [Number(match[1]), Number(match[2])] : [today[0], today[1]];
  if (month < 1 || month > 12 || year * 12 + month > today[0] * 12 + today[1] || year < 2024) [year, month] = [today[0], today[1]];
  const [py, pm] = shift(year, month, -1);
  const [ny, nm] = shift(year, month, 1);
  const from = casablancaMonthStart(year, month);
  const to = casablancaMonthStart(ny, nm);
  const prevFrom = casablancaMonthStart(py, pm);
  const isCurrent = year === today[0] && month === today[1];
  const end = isCurrent ? new Date() : to;

  const modules = config.modules ?? [];
  const hasRequests = !config.version || ["orders", "bookings", "quote_requests"].some((id) => modules.includes(id));
  const [s, p, linksRes, clickRows, contactsRes] = await Promise.all([
    periodStats(supabase, orgId, from, end),
    periodStats(supabase, orgId, prevFrom, from),
    supabase.from("card_links").select("id,label,url,cards!inner(organization_id)").eq("cards.organization_id", orgId),
    supabase.from("card_events").select("link_id").eq("organization_id", orgId).eq("event_type", "click").gte("created_at", from.toISOString()).lt("created_at", end.toISOString()).limit(5000),
    supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organization_id", orgId).gte("created_at", from.toISOString()).lt("created_at", end.toISOString()),
  ]);
  const names = new Map(((linksRes.data ?? []) as { id: string; label: string | null; url: string | null }[]).map((l) => [l.id, l.label || l.url || "Lien"]));
  const clicks = new Map<string, number>();
  for (const row of (clickRows.data ?? []) as { link_id: string | null }[]) {
    const label = row.link_id ? names.get(row.link_id) ?? "Lien supprimé" : "Boutons de la page";
    clicks.set(label, (clicks.get(label) ?? 0) + 1);
  }
  const topLinks = [...clicks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const newContacts = contactsRes.count ?? 0;

  const rows: [string, (x: PeriodStats) => number, boolean?][] = [
    ["Visites du profil", (x) => x.visits],
    ["dont scans NFC", (x) => x.nfc],
    ["dont scans QR code", (x) => x.qr],
    ["dont lien partagé & autres", (x) => x.direct],
    ["Contacts enregistrés", (x) => x.saves],
    ["Clics sur vos liens", (x) => x.clicks],
    ...(hasRequests ? [
      ["Commandes reçues", (x: PeriodStats) => x.orders],
      ["Réservations reçues", (x: PeriodStats) => x.bookings],
      ["Demandes de devis", (x: PeriodStats) => x.quotes],
      ["Chiffre d’affaires commandes (DH)", (x: PeriodStats) => x.revenue, true],
    ] as [string, (x: PeriodStats) => number, boolean][] : []),
  ];
  const highlights = [
    s.visits ? `${s.visits} visite${s.visits > 1 ? "s" : ""} de votre carte, ${evolution(s.visits, p.visits)} par rapport à ${monthLabel(py, pm)}.` : "Aucune visite ce mois-ci : partagez votre lien et faites scanner votre carte.",
    s.nfc + s.qr ? `${pct(s.nfc + s.qr, s.visits)} % des visites viennent d’un scan de votre carte NFC ou de votre QR code.` : "",
    s.saves ? `${pct(s.saves, s.visits)} % des visiteurs ont enregistré votre contact dans leur téléphone.` : "",
    hasRequests && s.received ? `${s.received} demande${s.received > 1 ? "s" : ""} reçue${s.received > 1 ? "s" : ""}, dont ${pct(s.handled, s.received)} % déjà traitée${s.handled > 1 ? "s" : ""}.` : "",
  ].filter(Boolean);

  return (
    <main className="mx-auto max-w-[820px] bg-white px-4 py-8 text-[#0A0703] sm:px-8 print:max-w-none print:px-0 print:py-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/dashboard/analytics" className="text-sm font-semibold text-[#5E5A52] underline-offset-4 hover:underline">← Statistiques</Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/rapport-mensuel?m=${key(py, pm)}`} className="inline-flex h-11 items-center rounded-full border-[1.5px] border-[#E2E0D8] px-4 text-sm font-semibold">‹ {monthLabel(py, pm)}</Link>
          {!isCurrent && <Link href={`/rapport-mensuel?m=${key(ny, nm)}`} className="inline-flex h-11 items-center rounded-full border-[1.5px] border-[#E2E0D8] px-4 text-sm font-semibold">{monthLabel(ny, nm)} ›</Link>}
          <PrintButton />
        </div>
      </div>

      <header className="flex items-start justify-between gap-4 border-b-2 border-[#0A0703] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#6F6B63]">Rapport mensuel · TouchCard Business</p>
          <h1 className="mt-1 text-[clamp(26px,5vw,38px)] font-semibold leading-tight tracking-[-0.03em]">{organization?.name ?? "Votre carte"}</h1>
          <p className="mt-1 text-lg"><span className="capitalize">{monthLabel(year, month)}</span>{isCurrent ? " (mois en cours)" : ""}</p>
        </div>
        <img src="/brand/touchcard-mark.svg" alt="" className="h-10 w-10" />
      </header>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Visites", s.visits, p.visits], ["Scans NFC & QR", s.nfc + s.qr, p.nfc + p.qr], ["Contacts enregistrés", s.saves, p.saves], hasRequests ? ["Demandes reçues", s.received, p.received] : ["Clics", s.clicks, p.clicks]].map(([label, v, before], i) => (
          <div key={String(label)} className={`rounded-[18px] border p-4 ${i === 0 ? "border-[#D7FF08] bg-[#D7FF08]" : "border-[#ECEBE6]"}`}>
            <div className="text-xs font-semibold text-[#5E5A52]">{label}</div>
            <div className="mt-1 text-[28px] font-semibold tracking-[-0.03em]">{v}</div>
            <div className="text-xs text-[#5E5A52]">{evolution(Number(v), Number(before))} vs mois précédent</div>
          </div>
        ))}
      </section>

      {highlights.length > 0 && (
        <section className="mt-6 rounded-[18px] bg-[#0A0703] p-5 text-white">
          <h2 className="text-base font-semibold text-[#D7FF08]">À retenir</h2>
          <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed">{highlights.map((h) => <li key={h}>• {h}</li>)}</ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Détail du mois</h2>
        <table className="mt-3 w-full border-collapse text-sm">
          <thead><tr className="border-b border-[#0A0703] text-left text-xs text-[#5E5A52]"><th className="py-2 font-semibold">Indicateur</th><th className="whitespace-nowrap py-2 pl-3 text-right font-semibold capitalize"><span className="sm:hidden">{shortMonth(year, month)}</span><span className="hidden sm:inline">{monthLabel(year, month)}</span></th><th className="whitespace-nowrap py-2 pl-3 text-right font-semibold capitalize"><span className="sm:hidden">{shortMonth(py, pm)}</span><span className="hidden sm:inline">{monthLabel(py, pm)}</span></th><th className="py-2 pl-3 text-right font-semibold"><span className="sm:hidden">Évol.</span><span className="hidden sm:inline">Évolution</span></th></tr></thead>
          <tbody>
            {rows.map(([label, get, money]) => (
              <tr key={label} className="border-b border-[#ECEBE6]">
                <td className={`py-2.5 ${label.startsWith("dont") ? "pl-4 text-[#5E5A52]" : "font-semibold"}`}>{label}</td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-semibold">{money ? formatDh(get(s)) : get(s)}</td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right text-[#5E5A52]">{money ? formatDh(get(p)) : get(p)}</td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right">{evolution(get(s), get(p))}</td>
              </tr>
            ))}
            <tr className="border-b border-[#ECEBE6]"><td className="py-2.5 font-semibold">Nouveaux contacts dans votre CRM</td><td className="py-2.5 text-right font-semibold">{newContacts}</td><td className="py-2.5 text-right text-[#5E5A52]">—</td><td /></tr>
          </tbody>
        </table>
      </section>

      <section className="mt-6 break-inside-avoid">
        <h2 className="text-lg font-semibold">Liens les plus cliqués</h2>
        {topLinks.length ? (
          <ol className="mt-3 grid gap-2">
            {topLinks.map(([label, v], i) => (
              <li key={label} className="flex items-center gap-3 rounded-[14px] bg-[#F4F3EE] px-3.5 py-2.5 text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0A0703] text-xs font-semibold text-[#D7FF08]">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
                <span>{v} clic{v > 1 ? "s" : ""}</span>
              </li>
            ))}
          </ol>
        ) : <p className="mt-2 text-sm text-[#5E5A52]">Aucun clic ce mois-ci.</p>}
      </section>

      <footer className="mt-8 border-t border-[#ECEBE6] pt-4 text-xs text-[#6F6B63]">
        Généré le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: TZ }).format(new Date())} · heures du Maroc · TouchCard Business
      </footer>
    </main>
  );
}
