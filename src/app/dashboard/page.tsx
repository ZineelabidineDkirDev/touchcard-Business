import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { OFFER_LABELS, tradeModeOf, type TradeMode } from "@/lib/client/trade";
import { relativeDate } from "@/lib/admin/card-look";
import { ClientOverview, type OverviewData } from "@/components/dashboard/client-overview";
import { rubriquesFor } from "@/lib/cards/service-recipes";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const money = (n: number) => `${new Intl.NumberFormat("fr-FR").format(Math.round(n)).replace(/ | /g, " ")} DH`;
const hhmm = (t: string) => String(t ?? "").slice(0, 5);
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

const MODULE_TEXT: Record<TradeMode, { kicker: string; title: string; col?: string; action?: string; done?: string; catTitle?: string }> = {
  health: { kicker: "SANTÉ & PRATICIENS", title: "Agenda des rendez-vous", catTitle: "Mes consultations" },
  booking: { kicker: "RÉSERVATIONS", title: "Planning des réservations" },
  order: { kicker: "COMMANDES", title: "Commandes en cours", catTitle: "Mon catalogue" },
  rental: { kicker: "LOCATION DE VOITURES", title: "Demandes de location", col: "Véhicule & dates", action: "Confirmer", done: "Confirmée", catTitle: "Mes véhicules" },
  gym: { kicker: "SALLE DE SPORT", title: "Demandes d’inscription", col: "Abonnement", action: "Valider", done: "Validée", catTitle: "Mes abonnements" },
  school: { kicker: "FORMATION", title: "Préinscriptions", col: "Programme", action: "Accepter", done: "Acceptée", catTitle: "Mes programmes" },
  quote: { kicker: "PRESTATIONS", title: "Demandes de devis", col: "Demande", action: "Confirmer", done: "Confirmée", catTitle: "Mes prestations" },
  none: { kicker: "DÉMARRAGE", title: "Préparons votre espace" },
};

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (isPlatformSuperAdmin(user.email)) redirect("/dashboard/admin");

  const { data: membership } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
  const orgId: string | undefined = membership?.organization_id;
  const [{ data: organization }, { data: cardsData }, { data: prospect }] = await Promise.all([
    orgId ? supabase.from("organizations").select("name,workspace_config").eq("id", orgId).maybeSingle() : Promise.resolve({ data: null }),
    orgId ? supabase.from("cards").select("id,slug,is_published,full_name,company_name,phone,email,avatar_url,bio,created_at").eq("organization_id", orgId).order("created_at") : Promise.resolve({ data: [] }),
    supabase.from("prospect_requests").select("full_name,card_type,project_needs").eq("user_id", user.id).maybeSingle(),
  ]);
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[]; template?: string };
  const modules = Array.isArray(config.modules) ? config.modules : [];
  const hasConfig = Boolean(config.version);
  const mode = tradeModeOf(modules, hasConfig);
  const cards = (cardsData ?? []) as Row[];
  const card = cards.find((c) => c.is_published) ?? cards[0] ?? null;
  const cardIds = cards.map((c) => c.id);
  const offerType = String(prospect?.card_type || config.template || "contact");

  const now = new Date();
  const start30 = new Date(now); start30.setHours(0, 0, 0, 0); start30.setDate(start30.getDate() - 29);
  const start14 = new Date(now); start14.setHours(0, 0, 0, 0); start14.setDate(start14.getDate() - 13);
  const today0 = new Date(now); today0.setHours(0, 0, 0, 0);
  const week = new Date(today0); week.setDate(week.getDate() + 7);
  const weekAgo = new Date(today0); weekAgo.setDate(weekAgo.getDate() - 6);

  const q = (table: string, cols: string) => supabase.from(table).select(cols).eq("organization_id", orgId);
  const safe = (p: PromiseLike<{ data: unknown }>) => Promise.resolve(p).then((r) => (r.data ?? []) as Row[], () => [] as Row[]);
  const none = Promise.resolve([] as Row[]);
  const has = (id: string) => modules.includes(id);

  const [events, contacts, appts, healthAppts, rules, healthRules, requests, rentals, vehicles, gymRegs, gymPlans, enrollments, programs, catalogItems, products, healthServices, products0] = await Promise.all([
    cardIds.length ? safe(supabase.from("card_events").select("event_type,created_at").in("card_id", cardIds).gte("created_at", start30.toISOString())) : none,
    orgId ? safe(q("contacts", "id,full_name,company,source,created_at").order("created_at", { ascending: false }).limit(5)) : none,
    orgId && has("bookings") && mode === "booking" ? safe(q("business_appointments", "id,customer_name,customer_phone,appointment_type,starts_at,ends_at,party_size,message,status,catalog_item_id,created_at").gte("starts_at", today0.toISOString()).order("starts_at").limit(40)) : none,
    orgId && mode === "health" ? safe(q("healthcare_appointments", "id,patient_name,patient_phone,starts_at,ends_at,consultation_mode,status,service_id,created_at").gte("starts_at", today0.toISOString()).order("starts_at").limit(40)) : none,
    orgId && mode === "booking" ? safe(q("business_availability_rules", "id,day_of_week,specific_date,starts_at,ends_at,is_available").order("day_of_week")) : none,
    orgId && mode === "health" ? safe(q("healthcare_availability_rules", "id,day_of_week,specific_date,starts_at,ends_at,is_available").order("day_of_week")) : none,
    orgId && (mode === "order" || mode === "quote") ? safe(q("workspace_requests", "id,request_type,customer_name,customer_phone,message,items,total,status,created_at").order("created_at", { ascending: false }).limit(40)) : none,
    orgId && mode === "rental" ? safe(q("rental_bookings", "id,customer_name,customer_phone,vehicle_id,pickup_date,return_date,total_amount,status,created_at").order("created_at", { ascending: false }).limit(20)) : none,
    orgId && mode === "rental" ? safe(q("rental_vehicles", "id,brand,model,daily_rate,is_published,is_active").limit(20)) : none,
    orgId && mode === "gym" ? safe(q("gym_registrations", "id,full_name,phone,membership_plan_id,status,created_at").order("created_at", { ascending: false }).limit(20)) : none,
    orgId && mode === "gym" ? safe(q("gym_membership_plans", "id,name,price,duration_days,is_active").limit(20)) : none,
    orgId && mode === "school" ? safe(q("school_enrollments", "id,student_name,guardian_phone,program_id,status,created_at").order("created_at", { ascending: false }).limit(20)) : none,
    orgId && mode === "school" ? safe(q("school_programs", "id,name,price,duration_label,is_active").limit(20)) : none,
    orgId && (has("service_catalog") || has("room_catalog")) ? safe(q("business_catalog_items", "id,name,price,item_type,is_active,duration_minutes").order("display_order").limit(20)) : none,
    orgId && has("product_catalog") ? safe(q("products", "id,name,price,is_active").limit(20)) : none,
    orgId && mode === "health" ? safe(q("healthcare_services", "id,name,price,duration_minutes,is_active").limit(20)) : none,
    none,
  ]);
  void products0;

  // Vues et scans : 30 jours, comparaison semaine / semaine précédente.
  const isView = (e: Row) => ["view", "qr_scan", "nfc_scan"].includes(e.event_type);
  const byDay = new Map<string, number>();
  events.filter(isView).forEach((e) => { const k = dayKey(new Date(e.created_at)); byDay.set(k, (byDay.get(k) ?? 0) + 1); });
  const series = Array.from({ length: 30 }, (_, i) => { const d = new Date(start30); d.setDate(d.getDate() + i); return { d, v: byDay.get(dayKey(d)) ?? 0 }; });
  const views7 = series.slice(-7).map(({ d, v }) => ({ x: d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", ""), v }));
  const views30 = series.map(({ d, v }, i) => ({ x: i === 0 || i % 5 === 4 ? String(d.getDate()) : "", v }));
  const inRange = (e: Row, from: Date, to?: Date) => { const t = new Date(e.created_at); return t >= from && (!to || t < to); };
  const viewsThis = events.filter((e) => isView(e) && inRange(e, weekAgo)).length;
  const viewsPrev = events.filter((e) => isView(e) && inRange(e, start14, weekAgo)).length;
  const scans = (from: Date, to?: Date) => events.filter((e) => ["qr_scan", "nfc_scan"].includes(e.event_type) && inRange(e, from, to)).length;
  const delta = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)} %` : a ? "Nouveau" : "—");

  // Module métier.
  const isToday = (iso: string) => dayKey(new Date(iso)) === dayKey(now);
  const svcName = new Map(healthServices.map((s) => [s.id, s.name]));
  const itemName = new Map(catalogItems.map((s) => [s.id, s.name]));
  const apptList = mode === "health"
    ? healthAppts.map((a) => ({ id: a.id, table: "health" as const, startsAt: a.starts_at, endsAt: a.ends_at, who: a.patient_name, what: (svcName.get(a.service_id) as string) || (a.consultation_mode === "teleconsultation" ? "Téléconsultation" : "Consultation"), status: a.status, phone: a.patient_phone }))
    : appts.map((a) => ({ id: a.id, table: "business" as const, startsAt: a.starts_at, endsAt: a.ends_at, who: a.customer_name, what: (itemName.get(a.catalog_item_id) as string) || (a.party_size ? `${a.party_size} pers.` : a.appointment_type === "consultation" ? "Consultation" : "Rendez-vous"), status: a.status, phone: a.customer_phone }));
  const ruleList = (mode === "health" ? healthRules : rules).filter((r) => r.day_of_week != null)
    .sort((a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7) || String(a.starts_at).localeCompare(String(b.starts_at)))
    .slice(0, 8).map((r) => ({ id: r.id, table: mode === "health" ? "health" as const : "business" as const, day: DAYS[r.day_of_week], range: `${hhmm(r.starts_at)} – ${hhmm(r.ends_at)}`, on: Boolean(r.is_available) }));

  const orderReqs = requests.filter((r) => r.request_type === "order");
  const orders = orderReqs.filter((r) => ["pending", "confirmed", "in_progress"].includes(r.status) || (r.status === "completed" && now.getTime() - new Date(r.created_at).getTime() < 2 * 86400000)).slice(0, 12)
    .map((r) => {
      const items = Array.isArray(r.items) ? r.items as Row[] : [];
      return { id: r.id, ref: `#${String(r.id).slice(0, 4).toUpperCase()}`, who: r.customer_name, items: items.map((i) => `${i.name}${Number(i.quantity) > 1 ? ` ×${i.quantity}` : ""}`).join(", ") || r.message || "Commande", total: r.total ? money(Number(r.total)) : "—", col: r.status === "pending" ? 0 : r.status === "completed" ? 2 : 1 };
    });
  const shop = has("product_catalog") && !has("service_catalog");

  const planName = new Map(gymPlans.map((p) => [p.id, p.name]));
  const programName = new Map(programs.map((p) => [p.id, p.name]));
  const vehicleName = new Map(vehicles.map((v) => [v.id, `${v.brand} ${v.model}`]));
  const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const leads = mode === "rental" ? rentals.map((r) => ({ id: r.id, table: "rental" as const, who: r.customer_name, phone: r.customer_phone, item: `${vehicleName.get(r.vehicle_id) ?? "Véhicule"} · ${fmtDate(r.pickup_date)} → ${fmtDate(r.return_date)}`, when: relativeDate(r.created_at, now), pending: r.status === "pending", status: r.status }))
    : mode === "gym" ? gymRegs.map((r) => ({ id: r.id, table: "gym" as const, who: r.full_name, phone: r.phone, item: (planName.get(r.membership_plan_id) as string) ?? "Abonnement", when: relativeDate(r.created_at, now), pending: ["pending", "contacted"].includes(r.status), status: r.status }))
    : mode === "school" ? enrollments.map((r) => ({ id: r.id, table: "school" as const, who: r.student_name, phone: r.guardian_phone, item: (programName.get(r.program_id) as string) ?? "Programme", when: relativeDate(r.created_at, now), pending: ["pending", "under_review"].includes(r.status), status: r.status }))
    : mode === "quote" ? requests.filter((r) => r.request_type !== "order").map((r) => ({ id: r.id, table: "request" as const, who: r.customer_name, phone: r.customer_phone, item: String(r.message || (r.request_type === "booking" ? "Réservation" : "Demande de devis")).slice(0, 80), when: relativeDate(r.created_at, now), pending: r.status === "pending", status: r.status }))
    : [];

  const catalog = mode === "rental" ? vehicles.filter((v) => v.is_active !== false).map((v) => ({ id: v.id, kind: "rental", name: `${v.brand} ${v.model}`, price: `${money(Number(v.daily_rate))} / jour`, on: Boolean(v.is_published) }))
    : mode === "gym" ? gymPlans.map((p) => ({ id: p.id, kind: "gym", name: p.name, price: `${money(Number(p.price))} · ${p.duration_days} j`, on: Boolean(p.is_active) }))
    : mode === "school" ? programs.map((p) => ({ id: p.id, kind: "school", name: p.name, price: [p.price != null ? money(Number(p.price)) : "", p.duration_label].filter(Boolean).join(" · ") || "—", on: Boolean(p.is_active) }))
    : mode === "health" ? healthServices.map((s) => ({ id: s.id, kind: "health", name: s.name, price: [s.price != null ? money(Number(s.price)) : "", `${s.duration_minutes} min`].filter(Boolean).join(" · "), on: Boolean(s.is_active) }))
    : [...catalogItems.map((c) => ({ id: c.id, kind: "business", itemType: c.item_type, name: c.name, price: money(Number(c.price)), on: Boolean(c.is_active) })),
       ...products.map((p) => ({ id: p.id, kind: "product", name: p.name, price: money(Number(p.price)), on: Boolean(p.is_active) }))];

  // KPI métier.
  const pend = (list: { status: string }[]) => list.filter((x) => x.status === "pending").length;
  const thisWeek = (list: Row[]) => list.filter((x) => new Date(x.created_at) >= weekAgo).length;
  const todayAppts = apptList.filter((a) => isToday(a.startsAt) && !["cancelled", "rejected"].includes(a.status));
  const trade: [string, string, string][] = mode === "health" ? [["Rendez-vous aujourd’hui", String(todayAppts.length), `${pend(todayAppts)} à confirmer`], ["Demandes de consultation", String(pend(apptList)), "à traiter"]]
    : mode === "booking" ? [["Réservations aujourd’hui", String(todayAppts.length), `${pend(todayAppts)} à confirmer`], ["Réservations à venir", String(apptList.filter((a) => new Date(a.startsAt) < week && !["cancelled", "rejected"].includes(a.status)).length), "sur 7 jours"]]
    : mode === "order" ? [["Commandes aujourd’hui", String(orderReqs.filter((r) => isToday(r.created_at)).length), `${orders.filter((o) => o.col === 0).length} nouvelle${orders.filter((o) => o.col === 0).length > 1 ? "s" : ""}`], ["Chiffre du jour", money(orderReqs.filter((r) => isToday(r.created_at) && !["rejected", "cancelled"].includes(r.status)).reduce((t, r) => t + Number(r.total || 0), 0)), "commandes en ligne"]]
    : mode === "rental" ? [["Demandes de location", String(thisWeek(rentals)), "cette semaine"], ["Véhicules publiés", String(vehicles.filter((v) => v.is_published).length), `sur ${vehicles.length}`]]
    : mode === "gym" ? [["Demandes d’inscription", String(thisWeek(gymRegs)), "cette semaine"], ["Membres actifs", String(gymRegs.filter((r) => ["approved", "active"].includes(r.status)).length), "inscriptions validées"]]
    : mode === "school" ? [["Préinscriptions", String(thisWeek(enrollments)), "cette semaine"], ["Inscrits", String(enrollments.filter((r) => ["accepted", "enrolled"].includes(r.status)).length), "tous programmes"]]
    : mode === "quote" ? [["Demandes de devis", String(leads.length), "reçues récemment"], ["À traiter", String(leads.filter((l) => l.pending).length), "en attente de réponse"]]
    : [["Contacts collectés", String(contacts.length), "derniers contacts"], ["Cartes publiées", String(cards.filter((c) => c.is_published).length), `sur ${cards.length} carte${cards.length > 1 ? "s" : ""}`]];

  const sources: Record<string, string> = { card: "Carte NFC", vcard: "Carte NFC", manual: "Ajout manuel", nfc: "Scan NFC", nfc_scan: "Scan NFC", qr: "QR code", qr_scan: "QR code", public_card: "Page publique", form: "Formulaire", link: "Lien partagé" };
  const contactRows = contacts.map((c) => ({ id: c.id, name: c.full_name, company: c.company || "—", source: sources[c.source] ?? (c.source ? "Autre" : "—"), date: relativeDate(c.created_at, now), fresh: now.getTime() - new Date(c.created_at).getTime() < 7 * 86400000 }));

  const notes: OverviewData["notifications"] = [
    ...apptList.filter((a) => a.status === "pending").map((a) => ({ tag: "RDV", title: mode === "health" ? "Nouveau rendez-vous" : "Nouvelle réservation", desc: `${a.who} · ${a.what}`, at: a.startsAt, href: mode === "health" ? "/dashboard/healthcare" : "/dashboard/modules" })),
    ...orderReqs.filter((r) => r.status === "pending").map((r) => ({ tag: "CMD", title: "Nouvelle commande", desc: `${r.customer_name}${r.total ? ` · ${money(Number(r.total))}` : ""}`, at: r.created_at, href: "/dashboard/requests" })),
    ...leads.filter((l) => l.pending).map((l) => ({ tag: "NEW", title: "Nouvelle demande", desc: `${l.who} · ${l.item}`, at: "", href: mode === "rental" ? "/dashboard/rentals" : mode === "quote" ? "/dashboard/requests" : "/dashboard/modules" })),
    ...contacts.slice(0, 2).map((c) => ({ tag: "CTC", title: "Nouveau contact", desc: `${c.full_name}${c.company ? ` · ${c.company}` : ""}`, at: c.created_at, href: "/dashboard/contacts" })),
  ].slice(0, 3).map((n) => ({ ...n, when: n.at ? relativeDate(n.at, now) : "" }));

  const profileReady = cards.some((c) => Boolean(c.phone || c.email) && Boolean(c.avatar_url || c.bio || c.company_name));
  const checklist = [
    { label: "Créer votre carte NFC", done: cards.length > 0, href: "/dashboard/cards" },
    { label: "Compléter vos coordonnées et votre présentation", done: profileReady, href: "/dashboard/cards" },
    { label: "Publier votre carte", done: cards.some((c) => c.is_published), href: "/dashboard/cards" },
    { label: "Partager votre lien ou votre QR code", done: viewsThis + viewsPrev > 0, href: "/dashboard/cards" },
  ];

  // Rubriques de la carte selon la formule choisie : prêtes ou à compléter.
  const serviceId = String(((prospect?.project_needs ?? {}) as { selected?: string[] }).selected?.[0] ?? "");
  const recipe = hasConfig ? rubriquesFor(modules, serviceId) : [];
  const rubriqueCounts = await Promise.all(recipe.map((r) => r.table && orgId
    ? Promise.resolve(supabase.from(r.table).select("id", { count: "exact", head: true }).eq("organization_id", orgId)).then((res) => res.count ?? 0, () => 0)
    : Promise.resolve(-1)));
  const rubriques = recipe.map((r, i) => ({ key: r.key, label: r.label, todo: r.todo, href: r.href, ready: r.key === "profile" ? profileReady : rubriqueCounts[i] !== 0 }));

  const fullName = String(user.user_metadata?.full_name || prospect?.full_name || card?.full_name || "").trim();
  const biz = String(organization?.name || card?.company_name || fullName || "votre activité");
  const total7 = views7.reduce((t, x) => t + x.v, 0), total30 = views30.reduce((t, x) => t + x.v, 0);

  const data: OverviewData = {
    hello: fullName.split(/\s+/).slice(0, fullName.startsWith("Dr") ? 2 : 1).join(" ") || "", fullName: card?.full_name || fullName || biz, biz,
    offer: OFFER_LABELS[offerType] ?? "TouchCard", offerType, slug: card?.slug ?? null, published: Boolean(card?.is_published),
    kpis: [
      { label: trade[0][0], value: trade[0][1], note: trade[0][2], chip: "Métier" },
      { label: trade[1][0], value: trade[1][1], note: trade[1][2], chip: "Métier" },
      { label: "Vues du profil", value: new Intl.NumberFormat("fr-FR").format(viewsThis).replace(/ | /g, " "), note: "vs semaine dernière", chip: delta(viewsThis, viewsPrev) },
      { label: "Scans NFC & QR", value: String(scans(weekAgo)), note: "vs semaine dernière", chip: delta(scans(weekAgo), scans(start14, weekAgo)) },
    ],
    views7, views30, total7, total30, up: viewsThis >= viewsPrev && viewsThis > 0,
    mode, module: MODULE_TEXT[mode], shop,
    appts: apptList.filter((a) => new Date(a.startsAt) < week), availability: ruleList, orders, leads, catalog: catalog.slice(0, 8),
    contacts: contactRows, notifications: notes, checklist, rubriques,
  };

  return <ClientOverview data={data} />;
}
