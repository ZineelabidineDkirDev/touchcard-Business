import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { periodStats } from "@/lib/analytics/period-stats";
import { formatDh } from "@/lib/admin/request-status";
import { ClientEmpty, ClientKpis, ClientPageHeader, clientDarkPanel, clientPanel } from "@/components/dashboard/client-ui";

const TZ = "Africa/Casablanca";
const PERIODS = { "7": 7, "30": 30, "90": 90 } as const;
type Period = keyof typeof PERIODS;
type Ev = { event_type: string; created_at: string; link_id: string | null };

const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
const hourOf = (d: Date) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(d));
const weekdayOf = (d: Date) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long" }).format(d);
const VISIT_TYPES = ["view", "nfc_scan", "qr_scan"];
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
function delta(now: number, before: number) {
  if (!before) return now ? "Nouveau" : undefined;
  const d = Math.round(((now - before) / before) * 100);
  return `${d > 0 ? "+" : ""}${d} %`;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await connection();
  const { p } = await searchParams;
  const period: Period = p && p in PERIODS ? (p as Period) : "30";
  const days = PERIODS[period];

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

  const now = new Date();
  const start = new Date(now.getTime() - days * 86400000);
  const prevStart = new Date(now.getTime() - 2 * days * 86400000);
  const types = ["view", "nfc_scan", "qr_scan", "click", "contact_save"] as const;

  const count = (type: string, from: Date, to: Date) => Promise.resolve(
    supabase.from("card_events").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("event_type", type).gte("created_at", from.toISOString()).lt("created_at", to.toISOString()),
  ).then((r) => r.count ?? 0, () => 0);

  const modules = config.modules ?? [];
  const hasRequests = !config.version || ["orders", "bookings", "quote_requests"].some((m) => modules.includes(m));
  const [current, previous, eventsRes, linksRes, contactsRes, req, pReq] = await Promise.all([
    Promise.all(types.map((t) => count(t, start, now))),
    Promise.all(types.map((t) => count(t, prevStart, start))),
    supabase.from("card_events").select("event_type,created_at,link_id").eq("organization_id", orgId).gte("created_at", start.toISOString()).order("created_at", { ascending: false }).limit(5000),
    supabase.from("card_links").select("id,label,url,cards!inner(organization_id)").eq("cards.organization_id", orgId),
    supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organization_id", orgId).gte("created_at", start.toISOString()),
    hasRequests ? periodStats(supabase, orgId, start, now) : null,
    hasRequests ? periodStats(supabase, orgId, prevStart, start) : null,
  ]);
  const [direct, nfc, qr, clicks, saves] = current;
  const [pDirect, pNfc, pQr, pClicks, pSaves] = previous;
  // Une visite par NFC ou QR est enregistrée comme « scan », pas comme « view » : une visite = vue + scans.
  const views = direct + nfc + qr;
  const pViews = pDirect + pNfc + pQr;
  const events = (eventsRes.data ?? []) as Ev[];
  const newContacts = contactsRes.count ?? 0;

  // Vues par jour (ou par semaine sur 90 jours)
  const step = days === 90 ? 7 : 1;
  const buckets: { label: string; v: number; from: string }[] = [];
  for (let i = days - step; i >= 0; i -= step) {
    const d = new Date(now.getTime() - i * 86400000);
    buckets.push({ from: dayKey(new Date(d.getTime() - (step - 1) * 86400000)), label: days === 7 ? new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "short" }).format(d).replace(".", "") : new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "numeric", month: step === 7 ? "short" : undefined }).format(d).replace(".", ""), v: 0 });
  }
  for (const e of events) {
    if (!VISIT_TYPES.includes(e.event_type)) continue;
    const k = dayKey(new Date(e.created_at));
    for (let b = buckets.length - 1; b >= 0; b--) if (k >= buckets[b].from) { buckets[b].v++; break; }
  }
  const max = Math.max(4, ...buckets.map((b) => b.v));
  const best = buckets.reduce((a, b) => (b.v > a.v ? b : a), buckets[0]);

  // Jours et heures de pointe (toutes interactions)
  const weekdays = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  const byDay = new Map(weekdays.map((d) => [d, 0]));
  const slots = [{ label: "Matin", range: "6 h – 12 h", v: 0 }, { label: "Après-midi", range: "12 h – 18 h", v: 0 }, { label: "Soir", range: "18 h – 0 h", v: 0 }, { label: "Nuit", range: "0 h – 6 h", v: 0 }];
  for (const e of events) {
    const d = new Date(e.created_at);
    byDay.set(weekdayOf(d), (byDay.get(weekdayOf(d)) ?? 0) + 1);
    const h = hourOf(d);
    slots[h >= 6 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : h >= 18 ? 2 : 3].v++;
  }
  const dayMax = Math.max(1, ...byDay.values());
  const slotTotal = slots.reduce((s, x) => s + x.v, 0);
  const topDay = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];

  // Liens les plus cliqués
  const linkNames = new Map(((linksRes.data ?? []) as { id: string; label: string | null; url: string | null }[]).map((l) => [l.id, l.label || l.url || "Lien"]));
  const linkClicks = new Map<string, number>();
  for (const e of events) if (e.event_type === "click") { const k = e.link_id ? linkNames.get(e.link_id) ?? "Lien supprimé" : "Boutons de la page"; linkClicks.set(k, (linkClicks.get(k) ?? 0) + 1); }
  const topLinks = [...linkClicks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const linkMax = Math.max(1, ...topLinks.map((l) => l[1]));

  const sources = [{ label: "Scan NFC", v: nfc }, { label: "QR code", v: qr }, { label: "Lien partagé & autres", v: direct }];
  const srcTotal = sources.reduce((s, x) => s + x.v, 0);
  const total = views + clicks + saves;

  return (
    <div className="tc-client-ui flex flex-col gap-5">
      <ClientPageHeader title="Statistiques" sub={`Comment votre carte ${organization?.name ? `« ${organization.name} » ` : ""}est vue et utilisée.`}
        actions={<div className="flex flex-wrap items-center gap-2"><Link href="/rapport-mensuel" className="inline-flex h-11 items-center rounded-full bg-[#0A0703] px-5 text-sm font-semibold text-white">Rapport mensuel</Link><nav aria-label="Période" className="flex gap-1 rounded-full border border-[#ECEBE6] bg-white p-1">
          {(Object.keys(PERIODS) as Period[]).map((k) => <Link key={k} href={`/dashboard/analytics?p=${k}`} aria-current={k === period ? "page" : undefined} className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors ${k === period ? "bg-[#0A0703] text-white" : "text-[#5E5A52] hover:bg-[#F4F3EE]"}`}>{k} jours</Link>)}
        </nav></div>} />

      <ClientKpis items={[
        { label: "Visites du profil", value: views, note: `vs ${pViews} la période précédente`, chip: delta(views, pViews) },
        { label: "Scans NFC & QR", value: nfc + qr, note: `${nfc} NFC · ${qr} QR`, chip: delta(nfc + qr, pNfc + pQr) },
        { label: "Clics sur vos liens", value: clicks, note: `${pct(clicks, views)} % des visiteurs`, chip: delta(clicks, pClicks) },
        { label: "Contacts enregistrés", value: saves, note: `${newContacts} nouveau${newContacts > 1 ? "x" : ""} contact${newContacts > 1 ? "s" : ""} CRM`, chip: delta(saves, pSaves) },
      ]} />

      {req && pReq && (
        <section className={clientPanel}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Demandes reçues</h2>
              <p className="mt-1 text-sm text-[#6F6B63]">Commandes, réservations et devis arrivés par votre carte sur {days} jours.</p>
            </div>
            <span className="text-sm text-[#6F6B63]">{pct(req.received, views)} % des visiteurs passent une demande</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Commandes", req.orders, pReq.orders],
              ["Réservations", req.bookings, pReq.bookings],
              ["Devis", req.quotes, pReq.quotes],
            ].map(([label, v, before]) => (
              <div key={String(label)} className="rounded-[20px] bg-[#F4F3EE] p-4">
                <div className="text-[13px] font-semibold text-[#6F6B63]">{label}</div>
                <div className="mt-1 text-2xl font-semibold">{v}</div>
                <div className="text-xs text-[#6F6B63]">{Number(before) ? `${delta(Number(v), Number(before))} vs période précédente` : "période précédente : 0"}</div>
              </div>
            ))}
            <div className="rounded-[20px] bg-[#0A0703] p-4 text-white">
              <div className="text-[13px] font-semibold text-white/65">Chiffre d’affaires commandes</div>
              <div className="mt-1 text-2xl font-semibold text-[#D7FF08]">{formatDh(req.revenue)}</div>
              <div className="text-xs text-white/65">commandes acceptées · {pct(req.handled, req.received)} % des demandes traitées</div>
            </div>
          </div>
        </section>
      )}

      {total === 0 ? (
        <ClientEmpty title={`Aucune activité sur ${days} jours`}>Partagez votre lien, faites scanner votre carte NFC ou votre QR code : les statistiques apparaîtront ici.</ClientEmpty>
      ) : (<>
        <div className="flex flex-wrap items-stretch gap-5">
          <section className={`${clientPanel} flex flex-[3_1_520px] flex-col`}>
            <h2 className="text-lg font-semibold">Visites {step === 7 ? "par semaine" : "par jour"}</h2>
            <p className="mt-1 text-sm text-[#6F6B63]">{views} visite{views > 1 ? "s" : ""} (NFC, QR et lien) sur {days} jours{best?.v ? ` · meilleur ${step === 7 ? "semaine du" : "jour :"} ${best.label} (${best.v})` : ""}</p>
            <div className="mt-5 flex min-h-[220px] flex-1 gap-3">
              <div aria-hidden="true" className="flex flex-col justify-between pb-6 text-right text-[11px] text-[#A19D94]"><span>{max}</span><span>{Math.round(max / 2)}</span><span>0</span></div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div role="img" aria-label={`Visites ${step === 7 ? "par semaine" : "par jour"} sur ${days} jours`} className={`flex min-h-[190px] flex-1 items-end border-b border-[#ECEBE6] ${buckets.length > 14 ? "gap-[4px]" : "gap-3"}`}>
                  {buckets.map((b, i) => <div key={i} className="flex h-full flex-1 items-end" title={`${b.label} : ${b.v}`}><span className={`w-full rounded-t-[6px] ${i === buckets.length - 1 ? "bg-[#0A0703]" : b === best && b.v ? "bg-[#D7FF08]" : buckets.length > 14 ? "bg-[#E3E1DA]" : "bg-[#D7FF08]"}`} style={{ height: `${Math.max(b.v ? 6 : 2, (b.v / max) * 92)}%` }} /></div>)}
                </div>
                <div aria-hidden="true" className={`flex pt-2 ${buckets.length > 14 ? "gap-[4px]" : "gap-3"}`}>{buckets.map((b, i) => <span key={i} className="flex-1 whitespace-nowrap text-center text-[11px] capitalize text-[#A19D94]">{buckets.length > 14 && i % 6 !== 0 && i !== buckets.length - 1 ? "" : b.label}</span>)}</div>
              </div>
            </div>
          </section>

          <section className={`${clientDarkPanel} flex flex-[2_1_320px] flex-col`}>
            <h2 className="text-lg font-semibold">Comment on vous découvre</h2>
            <p className="mt-1 text-sm text-white/60">Origine des visites de votre page.</p>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-white/10">
              {sources.map((s, i) => s.v ? <span key={s.label} className={i === 0 ? "bg-[#D7FF08]" : i === 1 ? "bg-white" : "bg-white/35"} style={{ width: `${pct(s.v, srcTotal)}%` }} /> : null)}
            </div>
            <div className="mt-4 grid gap-1">
              {sources.map((s, i) => (
                <div key={s.label} className="flex items-center gap-3 border-t border-white/10 py-3 first:border-t-0">
                  <span className={`h-2.5 w-2.5 rounded-full ${i === 0 ? "bg-[#D7FF08]" : i === 1 ? "bg-white" : "bg-white/35"}`} />
                  <span className="flex-1 text-sm font-semibold">{s.label}</span>
                  <span className="text-sm text-white/60">{s.v}</span>
                  <span className="w-12 text-right text-sm font-semibold">{pct(s.v, srcTotal)} %</span>
                </div>
              ))}
            </div>
            <div className="mt-auto rounded-2xl bg-[#D7FF08] p-3.5 text-[#0A0703]">
              <div className="text-[13px] font-semibold">Conversion</div>
              <div className="text-xl font-semibold">{pct(saves, views)} % des visiteurs enregistrent votre contact</div>
            </div>
          </section>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <section className={clientPanel}>
            <h2 className="text-lg font-semibold">Liens les plus cliqués</h2>
            <div className="mt-4 grid gap-3">
              {topLinks.length ? topLinks.map(([label, v]) => (
                <div key={label}>
                  <div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{label}</span><span className="text-[#6F6B63]">{v}</span></div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F4F3EE]"><div className="h-full rounded-full bg-[#0A0703]" style={{ width: `${pct(v, linkMax)}%` }} /></div>
                </div>
              )) : <p className="rounded-[20px] bg-[#F4F3EE] p-5 text-center text-sm text-[#6F6B63]">Aucun clic sur la période.</p>}
            </div>
          </section>

          <section className={clientPanel}>
            <h2 className="text-lg font-semibold">Meilleurs jours</h2>
            <p className="mt-1 text-sm text-[#6F6B63]">{topDay?.[1] ? <>Le <span className="font-semibold text-[#0A0703]">{topDay[0]}</span> est votre jour le plus actif.</> : "Toutes interactions confondues."}</p>
            <div className="mt-4 flex h-[150px] items-end gap-2">
              {weekdays.map((d) => { const v = byDay.get(d) ?? 0; return (
                <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${d} : ${v}`}>
                  <span className={`w-full rounded-t-[6px] ${d === topDay?.[0] && v ? "bg-[#0A0703]" : "bg-[#D7FF08]"}`} style={{ height: `${Math.max(v ? 6 : 2, (v / dayMax) * 100)}%` }} />
                  <span className="text-[11px] capitalize text-[#A19D94]">{d.slice(0, 3)}</span>
                </div>
              ); })}
            </div>
          </section>

          <section className={clientPanel}>
            <h2 className="text-lg font-semibold">Heures de pointe</h2>
            <div className="mt-4 grid gap-2.5">
              {slots.map((s) => (
                <div key={s.label} className="flex items-center gap-3 rounded-[18px] bg-[#FAFAF7] p-3">
                  <div className="w-24"><div className="text-sm font-semibold">{s.label}</div><div className="text-xs text-[#6F6B63]">{s.range}</div></div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ECEBE6]"><div className="h-full rounded-full bg-[#0A0703]" style={{ width: `${pct(s.v, slotTotal)}%` }} /></div>
                  <span className="w-11 text-right text-sm font-semibold">{pct(s.v, slotTotal)} %</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </>)}
      {events.length >= 5000 && <p className="text-xs text-[#6F6B63]">Les graphiques détaillés portent sur les 5 000 dernières interactions ; les totaux restent exacts.</p>}
    </div>
  );
}
