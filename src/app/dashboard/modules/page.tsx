import { PaginatedList } from "@/components/dashboard/pagination";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MediaImagePicker } from "@/components/dashboard/media-image-picker";
import { RequestCard } from "@/components/dashboard/request-card";
import { dateTimeLabel, dayLabel, greeting, whatsappLink, type RequestAction } from "@/lib/requests/format";
import { CRAFT_RULES, detectCraftSector } from "@/lib/cards/sector-rules";
import { CreativeItemsSection } from "@/components/dashboard/creative-items-section";
import { detectArtisanTrade } from "@/lib/cards/artisan-trades";
import {
  createAvailabilityRule, createBusinessCatalogItem, updateBusinessCatalogItem, deleteBusinessCatalogItem, setBusinessCatalogItemVisibility, createGymPlan, updateGymPlan, setGymPlanVisibility, createSchoolProgram, updateSchoolProgram, setSchoolProgramVisibility,
  updateAppointmentStatus, updateGymRegistrationStatus, updateSchoolEnrollmentStatus,
} from "@/app/actions/business-modules";

const apptLabels: Record<string, string> = { pending: "Nouvelle", confirmed: "Confirmée", completed: "Terminée", rejected: "Refusée", cancelled: "Annulée" };
const gymLabels: Record<string, string> = { pending: "Nouvelle", contacted: "Contacté", approved: "Approuvée", active: "Abonné", rejected: "Refusée", cancelled: "Annulée" };
const schoolLabels: Record<string, string> = { pending: "Nouvelle", under_review: "Dossier à l’étude", accepted: "Acceptée", enrolled: "Inscrit(e)", rejected: "Refusée", cancelled: "Annulée" };
const reopen: RequestAction[] = [{ status: "pending", label: "Rouvrir" }];
const apptActions = (s: string): RequestAction[] => s === "pending" ? [{ status: "confirmed", label: "Confirmer", primary: true }, { status: "rejected", label: "Refuser" }] : s === "confirmed" ? [{ status: "completed", label: "Marquer terminée", primary: true }, { status: "cancelled", label: "Annuler" }] : reopen;
const gymActions = (s: string): RequestAction[] => s === "pending" ? [{ status: "contacted", label: "Contacté", primary: true }, { status: "rejected", label: "Refuser" }] : s === "contacted" ? [{ status: "approved", label: "Approuver", primary: true }, { status: "rejected", label: "Refuser" }] : s === "approved" ? [{ status: "active", label: "Abonnement actif", primary: true }] : s === "active" ? [{ status: "cancelled", label: "Résilier" }] : reopen;
const schoolActions = (s: string): RequestAction[] => s === "pending" ? [{ status: "under_review", label: "Étudier le dossier", primary: true }, { status: "rejected", label: "Refuser" }] : s === "under_review" ? [{ status: "accepted", label: "Accepter", primary: true }, { status: "rejected", label: "Refuser" }] : s === "accepted" ? [{ status: "enrolled", label: "Inscription finalisée", primary: true }] : reopen;
const appointmentKind = (type: string, trade: string) => type === "restaurant_booking" || trade === "food" ? "Réservation de table" : trade === "hospitality" ? "Réservation" : trade === "realestate" ? "Visite" : type === "consultation" && trade === "generic" ? "Consultation" : "Rendez-vous";
const apptMessage = (name: string, org: string, status: string, what: string, when: string) => { const hello = greeting(name, org); if (status === "confirmed") return `${hello} Votre ${what}${when ? " du " + when : ""} est confirmé(e). À bientôt !`; if (status === "rejected" || status === "cancelled") return `${hello} Nous ne pouvons pas maintenir votre ${what}${when ? " du " + when : ""}. Voulez-vous choisir un autre créneau ?`; if (status === "completed") return `${hello} Merci pour votre visite !`; return `${hello} Nous avons bien reçu votre demande${when ? " pour le " + when : ""}.`; };
const gymMessage = (name: string, org: string, status: string, plan?: string) => { const hello = greeting(name, org); if (status === "approved" || status === "active") return `${hello} Votre inscription${plan ? " (" + plan + ")" : ""} est validée. Bienvenue !`; if (status === "rejected") return `${hello} Nous ne pouvons pas donner suite à votre inscription pour le moment.`; return `${hello} Merci pour votre demande d’inscription${plan ? " à la formule " + plan : ""}. Quand pouvez-vous passer nous voir ?`; };
const schoolMessage = (name: string, org: string, status: string, student: string, program?: string) => { const hello = greeting(name, org); if (status === "accepted" || status === "enrolled") return `${hello} La préinscription de ${student}${program ? " en " + program : ""} est acceptée. Nous vous recontactons pour finaliser le dossier.`; if (status === "under_review") return `${hello} Le dossier de ${student} est à l’étude. Nous revenons vers vous rapidement.`; if (status === "rejected") return `${hello} Nous ne pouvons pas donner suite à la préinscription de ${student} pour le moment.`; return `${hello} Nous avons bien reçu la préinscription de ${student}${program ? " en " + program : ""}.`; };
const pendingFirst = (rows: any[] | null | undefined) => [...(rows ?? [])].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));

/** Textes de la section photos selon le métier : pas d'exemple de mariage chez un barbier ou un vétérinaire. */
function projectsCopy(kind: string | null) {
  switch (kind) {
    case "photographer": return { projectsTitle: "Portfolio · vos projets photo", projectsIntro: "Chaque projet regroupe ses photos (mariage d’Amine & Sara, shooting produit…). Vos clients les parcourent sur votre carte avant de réserver.", titlePlaceholder: "Titre du projet (ex. Mariage à Marrakech)", categoryPlaceholder: "Ex. Mariage, portrait, produit" };
    case "trades": return { projectsTitle: "Vos réalisations · chantiers", projectsIntro: "Montrez vos chantiers terminés (avant / après, photos du travail fini) : c’est ce qui rassure le plus avant une demande de devis.", titlePlaceholder: "Titre du chantier (ex. Rénovation salle de bain)", categoryPlaceholder: "Ex. Salle de bain, cuisine, façade" };
    case "crafts": return { projectsTitle: "Vos réalisations sur mesure", projectsIntro: "Chaque album montre une pièce ou une commande réalisée. Vos clients s’en inspirent avant de vous demander un devis.", titlePlaceholder: "Titre de la réalisation (ex. Tapis berbère sur commande)", categoryPlaceholder: "Ex. Tapis, poterie, cuir" };
    case "veterinary": return { projectsTitle: "Photos de votre clinique", projectsIntro: "Montrez votre clinique, votre équipe et votre matériel : vos clients savent où ils emmènent leur animal.", titlePlaceholder: "Titre de l’album (ex. Notre salle de soins)", categoryPlaceholder: "Ex. Clinique, équipe, matériel" };
    case "artist": case "musician": return { projectsTitle: "Portfolio · vos œuvres", projectsIntro: "Chaque album regroupe une œuvre, une exposition ou une prestation. Vos clients les parcourent sur votre carte.", titlePlaceholder: "Titre (ex. Exposition Rabat 2026)", categoryPlaceholder: "Ex. Peinture, calligraphie, concert" };
    default: return { projectsTitle: "Galerie photos", projectsIntro: "Chaque album regroupe plusieurs photos de votre activité : vos réalisations, votre local, votre équipe. Vos clients les parcourent sur votre carte.", titlePlaceholder: "Titre de l’album (ex. Nos réalisations)", categoryPlaceholder: "Ex. Réalisations, local, équipe" };
  }
}

export default async function BusinessModulesPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("organization_members")
    .select("organization_id,role").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership?.organization_id) notFound();
  const organizationId = membership.organization_id;
  const canManage = ["organization_admin", "manager", "super_admin"].includes(String(membership.role));
  const { data: organization } = await supabase.from("organizations")
    .select("name,workspace_config").eq("id", organizationId).maybeSingle();
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[]; original_client_choices?: { activity_sector?: string; project_needs?: { selected?: string[] } } };
  const modules = Array.isArray(config.modules) ? config.modules : [];
  const enabled = (id: string) => !config.version || modules.includes(id);
  const canCatalog = enabled("service_catalog") || enabled("room_catalog");
  const canAppointments = enabled("bookings") || enabled("doctor_appointments");
  const canGym = enabled("gym_registration");
  const canSchool = enabled("school_registration");
  const canAvailability = enabled("availability_calendar");
  const sector = String(config.original_client_choices?.activity_sector ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const businessName = String(organization?.name ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const selectedNeeds = (config.original_client_choices?.project_needs?.selected ?? []).join(" ");
  const trade = catalogTrade(`${sector} ${businessName} ${selectedNeeds}`, modules);
  const orgName = String(organization?.name ?? "");
  // Portfolio (projets) : module « gallery » ; musique & billetterie : module « music ».
  const canProjects = config.version ? modules.includes("gallery") : false;
  const canMusic = config.version ? modules.includes("music") : false;
  if (!canCatalog && !canAppointments && !canGym && !canSchool && !canAvailability && !canProjects && !canMusic) notFound();
  const craftForProjects = detectCraftSector(`${sector} ${businessName} ${selectedNeeds}`);
  const isTradesman = trade.key === "artisan";

  const [catalog, rules, appointments, plans, gymRegistrations, programs, enrollments, creative] = await Promise.all([
    canCatalog ? supabase.from("business_catalog_items").select("*").eq("organization_id", organizationId).in("item_type", ["service", "menu", "room"]).order("display_order").order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    canAvailability ? supabase.from("business_availability_rules").select("*").eq("organization_id", organizationId).order("day_of_week").order("starts_at") : Promise.resolve({ data: [] }),
    canAppointments ? supabase.from("business_appointments").select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
    canGym ? supabase.from("gym_membership_plans").select("*").eq("organization_id", organizationId).order("display_order").order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    canGym ? supabase.from("gym_registrations").select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
    canSchool ? supabase.from("school_programs").select("*").eq("organization_id", organizationId).order("display_order").order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    canSchool ? supabase.from("school_enrollments").select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
    canProjects || canMusic ? supabase.from("business_catalog_items").select("*").eq("organization_id", organizationId).in("item_type", ["project", "track", "event"]).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  const dayNames = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

  return <div className="mx-auto max-w-7xl space-y-8">
    <header><h1 className="mt-2 text-3xl font-black text-slate-950">Mes modules métier</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Gérez vos prestations, disponibilités, rendez-vous, abonnements et inscriptions depuis un espace unique. Seuls les modules activés par TouchCard apparaissent ici.</p></header>

    {canCatalog && <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle title={trade.title} description={trade.intro}/>
      {canManage && <form action={createBusinessCatalogItem} className="grid gap-3 rounded-2xl border border-[#0A0703]/10 bg-[#F6F6F2] p-4 sm:grid-cols-2 lg:grid-cols-6">
        {trade.types.length > 1
          ? <select name="item_type" defaultValue={trade.types[0].value} aria-label="Type" className={field + " bg-white"}>{trade.types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
          : <input type="hidden" name="item_type" value={trade.types[0].value}/>}
        <input name="name" required maxLength={140} placeholder={trade.namePlaceholder} aria-label="Nom" className={field + (trade.types.length > 1 ? "" : " sm:col-span-2")}/>
        <label className="relative"><input name="price" type="number" min="0" step="0.01" inputMode="decimal" placeholder={trade.pricePlaceholder} aria-label="Prix" className={field + " w-full pr-12"}/><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">DH</span></label>
        {trade.showDuration && <input name="duration_minutes" type="number" min="0" inputMode="numeric" placeholder={trade.durationPlaceholder} aria-label="Durée" className={field}/>}
        {trade.showCapacity && <input name="capacity" type="number" min="0" inputMode="numeric" placeholder={trade.capacityPlaceholder} aria-label="Capacité" className={field}/>}
        <input type="hidden" name="currency" value="MAD"/>
        <textarea name="description" placeholder={trade.descriptionPlaceholder} rows={2} aria-label="Description" className={field + " sm:col-span-2 lg:col-span-6"}/>
        <div className="sm:col-span-2 lg:col-span-6"><MediaImagePicker organizationId={organizationId} name="image_url" label={trade.photoLabel} /></div>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-black text-[#D7FF08] sm:col-span-2 lg:col-span-6">{trade.addLabel}</button>
      </form>}
      {!canManage && <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">Votre rôle permet de consulter cette liste. Un administrateur ou gestionnaire peut la modifier.</p>}
      <PaginatedList label="éléments" className="grid gap-3 md:grid-cols-2" empty={<Empty text={trade.empty}/>}>{(catalog.data ?? []).map((item: any) => <CatalogCard key={item.id} item={item} trade={trade} canManage={canManage} organizationId={organizationId}/>)}</PaginatedList>
    </section>}

    {(canProjects || canMusic) && <CreativeItemsSection organizationId={organizationId} canManage={canManage} items={(creative.data ?? []) as any[]} showProjects={canProjects} showMusic={canMusic}
      {...projectsCopy(isTradesman ? "trades" : craftForProjects)} />}

    {canAvailability && <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle title="Calendrier de disponibilités" description="Définissez les plages horaires et la capacité de réservation."/>
      {canManage && <form action={createAvailabilityRule} className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <select name="day_of_week" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{dayNames.map((day, index) => <option key={day} value={index}>{day}</option>)}</select>
        <input name="specific_date" type="date" aria-label="Ou date précise" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"/>
        <input name="starts_at" type="time" required defaultValue="09:00" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"/>
        <input name="ends_at" type="time" required defaultValue="17:00" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"/>
        <input name="slot_minutes" type="number" min="5" max="240" defaultValue="30" placeholder="Durée créneau" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"/>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-bold text-[#D7FF08]">Ajouter plage</button>
      </form>}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{(rules.data ?? []).map((rule: any) => <div key={rule.id} className="rounded-xl border border-slate-200 p-3 text-sm"><strong>{rule.specific_date || dayNames[rule.day_of_week ?? 0]}</strong><p className="mt-1 text-slate-500">{String(rule.starts_at).slice(0,5)} – {String(rule.ends_at).slice(0,5)} · créneau {rule.slot_minutes} min · capacité {rule.capacity}</p></div>)}{!(rules.data?.length) && <Empty text="Aucune disponibilité configurée."/>}</div>
    </section>}

    {canAppointments && <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle title="Rendez-vous & réservations" description="Consultez les demandes privées reçues depuis votre carte NFC et mettez leur statut à jour."/>
      <div className="grid gap-3 sm:grid-cols-3"><Metric label="Total" value={appointments.data?.length ?? 0}/><Metric label="En attente" value={(appointments.data ?? []).filter((x: any) => x.status === "pending").length}/><Metric label="Confirmés" value={(appointments.data ?? []).filter((x: any) => x.status === "confirmed").length}/></div>
      <PaginatedList label="rendez-vous" className="grid gap-3.5 lg:grid-cols-2">{pendingFirst(appointments.data).map((item: any) => <RequestCard key={item.id} id={item.id} kind={appointmentKind(item.appointment_type, trade.key)} name={item.customer_name} createdAt={item.created_at}
        status={item.status} statusLabel={(s) => apptLabels[s] ?? s} statuses={["pending","confirmed","completed","rejected","cancelled"]} actions={apptActions(item.status)} formAction={updateAppointmentStatus} canManage={canManage}
        highlight={item.starts_at ? { label: "Le", value: dateTimeLabel(item.starts_at) } : null} details={[item.party_size > 1 ? `${item.party_size} personnes` : null]}
        message={item.message} phone={item.customer_phone} email={item.customer_email}
        whatsapp={whatsappLink(item.customer_phone, apptMessage(item.customer_name, orgName, item.status, appointmentKind(item.appointment_type, trade.key).toLowerCase(), item.starts_at ? dateTimeLabel(item.starts_at) : ""))}/>)}</PaginatedList>
      {!(appointments.data?.length) && <Empty text="Aucune demande de rendez-vous reçue."/>}
    </section>}

    {canGym && <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle title="Salle de sport · abonnements" description="Créez vos formules et suivez les demandes d'inscription."/>
      {canManage && <form action={createGymPlan} className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input name="name" required placeholder="Nom de la formule" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="price" required type="number" min="0" step="0.01" placeholder="Prix (DH)" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="duration_days" required type="number" min="1" defaultValue="30" placeholder="Durée (jours)" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input type="hidden" name="currency" value="MAD"/>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-bold text-[#D7FF08]">Créer formule</button>
        <textarea name="description" placeholder="Description" rows={2} className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <textarea name="benefits" placeholder="Avantages (un par ligne)" rows={2} className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
      </form>}
      <div className="grid gap-3 md:grid-cols-2">{(plans.data ?? []).map((plan: any) => <article key={plan.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-2"><h3 className="font-bold text-slate-900">{plan.name}</h3><span className="text-[10px] font-bold text-slate-500">{plan.is_active?"Publié":"Masqué"}</span></div><p className="mt-1 text-sm text-slate-500">{plan.duration_days} jours · {(plan.benefits ?? []).join(" · ")}</p><p className="mt-2 font-black text-[#0A0703]">{formatDH(plan.price)}</p>{canManage&&<><form action={setGymPlanVisibility} className="mt-3"><input type="hidden" name="id" value={plan.id}/><input type="hidden" name="is_active" value={plan.is_active?"false":"true"}/><button className="text-xs font-bold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4">{plan.is_active?"Masquer de la carte NFC":"Publier sur la carte NFC"}</button></form><details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-slate-600">Modifier la formule</summary><form action={updateGymPlan} className="mt-2 grid gap-2"><input type="hidden" name="id" value={plan.id}/><input name="name" required defaultValue={plan.name} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="price" type="number" min="0" step="0.01" defaultValue={plan.price} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="duration_days" type="number" min="1" defaultValue={plan.duration_days} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><textarea name="description" defaultValue={plan.description||""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><textarea name="benefits" defaultValue={(plan.benefits||[]).join("\n")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><button className="rounded-lg bg-[#0A0703] px-3 py-2 text-xs font-bold text-[#D7FF08]">Enregistrer</button></form></details></>}</article>)}{!(plans.data?.length) && <Empty text="Aucune formule d'abonnement créée."/>}</div>
      <h3 className="pt-3 text-lg font-black text-slate-900">Demandes d’inscription</h3>
      <PaginatedList label="inscriptions" className="grid gap-3.5 lg:grid-cols-2">{pendingFirst(gymRegistrations.data).map((item: any) => { const plan = (plans.data ?? []).find((pl: any) => pl.id === item.membership_plan_id); return <RequestCard key={item.id} id={item.id} kind={plan ? "Inscription · " + plan.name : "Inscription"} name={item.full_name} createdAt={item.created_at}
        status={item.status} statusLabel={(s) => gymLabels[s] ?? s} statuses={["pending","contacted","approved","active","rejected","cancelled"]} actions={gymActions(item.status)} formAction={updateGymRegistrationStatus} canManage={canManage}
        highlight={item.preferred_start_date ? { label: "Début", value: dayLabel(item.preferred_start_date) } : null} details={[plan ? formatDH(plan.price) + " · " + plan.duration_days + " jours" : null]}
        message={item.fitness_goals} phone={item.phone} email={item.email}
        whatsapp={whatsappLink(item.phone, gymMessage(item.full_name, orgName, item.status, plan?.name))}/>; })}</PaginatedList>
      {!(gymRegistrations.data?.length) && <Empty text="Aucune inscription reçue."/>}
    </section>}

    {canSchool && <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle title="École & formation · programmes" description="Publiez vos programmes et gérez les préinscriptions des élèves."/>
      {canManage && <form action={createSchoolProgram} className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input name="title" required placeholder="Nom du programme" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="duration_label" placeholder="Durée (ex. 3 mois)" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="price" type="number" min="0" step="0.01" placeholder="Prix (DH)" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-bold text-[#D7FF08]">Publier programme</button>
        <textarea name="description" placeholder="Description" rows={2} className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="start_date" type="date" aria-label="Date début" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="end_date" type="date" aria-label="Date fin" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
        <input name="capacity" type="number" min="1" placeholder="Places disponibles" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
      </form>}
      <div className="grid gap-3 md:grid-cols-2">{(programs.data ?? []).map((program: any) => <article key={program.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-2"><h3 className="font-bold text-slate-900">{program.title}</h3><span className="text-[10px] font-bold text-slate-500">{program.is_active?"Publié":"Masqué"}</span></div><p className="mt-1 text-sm text-slate-500">{program.duration_label || "Durée à préciser"} · {program.start_date || "Date à définir"}</p>{program.description && <p className="mt-2 text-sm text-slate-600">{program.description}</p>}{canManage&&<><form action={setSchoolProgramVisibility} className="mt-3"><input type="hidden" name="id" value={program.id}/><input type="hidden" name="is_active" value={program.is_active?"false":"true"}/><button className="text-xs font-bold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4">{program.is_active?"Masquer de la carte NFC":"Publier sur la carte NFC"}</button></form><details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-slate-600">Modifier le programme</summary><form action={updateSchoolProgram} className="mt-2 grid gap-2"><input type="hidden" name="id" value={program.id}/><input name="title" required defaultValue={program.title} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="duration_label" defaultValue={program.duration_label||""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="price" type="number" min="0" step="0.01" defaultValue={program.price??""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><textarea name="description" defaultValue={program.description||""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="start_date" type="date" defaultValue={program.start_date||""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="end_date" type="date" defaultValue={program.end_date||""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="capacity" type="number" min="1" defaultValue={program.capacity||""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><button className="rounded-lg bg-[#0A0703] px-3 py-2 text-xs font-bold text-[#D7FF08]">Enregistrer</button></form></details></>}</article>)}{!(programs.data?.length) && <Empty text="Aucun programme publié."/>}</div>
      <h3 className="pt-3 text-lg font-black text-slate-900">Préinscriptions reçues</h3>
      <PaginatedList label="inscriptions" className="grid gap-3.5 lg:grid-cols-2">{pendingFirst(enrollments.data).map((item: any) => { const program = (programs.data ?? []).find((pr: any) => pr.id === item.program_id); const phone = item.guardian_phone || item.student_phone; return <RequestCard key={item.id} id={item.id} kind={program ? "Préinscription · " + program.title : "Préinscription"} name={item.student_name} createdAt={item.created_at}
        status={item.status} statusLabel={(s) => schoolLabels[s] ?? s} statuses={["pending","under_review","accepted","enrolled","rejected","cancelled"]} actions={schoolActions(item.status)} formAction={updateSchoolEnrollmentStatus} canManage={canManage}
        highlight={program?.start_date ? { label: "Rentrée", value: dayLabel(program.start_date) } : null}
        details={[item.guardian_name ? "Parent : " + item.guardian_name : null, item.student_birth_date ? "Né(e) le " + new Date(item.student_birth_date + "T12:00:00Z").toLocaleDateString("fr-FR") : null, item.previous_education]}
        message={item.message} phone={phone} email={item.guardian_email || item.student_email}
        whatsapp={whatsappLink(phone, schoolMessage(item.guardian_name || item.student_name, orgName, item.status, item.student_name, program?.title))}/>; })}</PaginatedList>
      {!(enrollments.data?.length) && <Empty text="Aucune préinscription reçue."/>}
    </section>}
  </div>;
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return <header><h2 className="text-xl font-black text-slate-950">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></header>;
}
function Empty({ text }: { text: string }) { return <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">{text}</p>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-black text-slate-900">{value}</p></div>; }

const field = "rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0A0703] focus:ring-2 focus:ring-[#D7FF08]";

/** Prix au format marocain : « 1 250 DH ». */
function formatDH(value: unknown) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "";
  return `${amount.toLocaleString("fr-FR", { maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, " ")} DH`;
}

type CatalogTrade = {
  key: "food" | "hospitality" | "beauty" | "artisan" | "realestate" | "generic";
  title: string; intro: string;
  types: { value: "menu" | "room" | "service"; label: string }[];
  namePlaceholder: string; pricePlaceholder: string; descriptionPlaceholder: string;
  photoLabel: string; addLabel: string; empty: string;
  showDuration: boolean; durationPlaceholder: string;
  showCapacity: boolean; capacityPlaceholder: string;
  zeroPrice: string; pricePrefix?: string;
  /** Nom d'un élément du catalogue (Formule, Gâteau, Œuvre…). */
  kindLabel?: string;
};

/** Vocabulaire et champs du catalogue selon le métier du client (mêmes règles que la carte publique). */
function catalogTrade(sector: string, modules: string[]): CatalogTrade {
  const base = { showDuration: false, durationPlaceholder: "Durée (min)", showCapacity: false, capacityPlaceholder: "Capacité", zeroPrice: "Prix sur demande" };
  // Photographe, pâtisserie, artiste, artisanat d'art : vocabulaire et règles de lib/cards/sector-rules.
  const craft = detectCraftSector(sector);
  if (craft) {
    const c = CRAFT_RULES[craft].catalog;
    return {
      ...base, key: craft === "pastry" ? "food" : "generic", title: c.title, intro: c.intro,
      types: [{ value: c.orderable ? "menu" : "service", label: c.itemLabel }],
      namePlaceholder: c.namePlaceholder, pricePlaceholder: c.pricePrefix ? "À partir de" : "Prix", descriptionPlaceholder: c.descriptionPlaceholder,
      photoLabel: c.photoLabel, addLabel: c.addLabel, empty: c.empty,
      showDuration: c.showDuration, durationPlaceholder: c.durationPlaceholder, zeroPrice: c.zeroPrice, pricePrefix: c.pricePrefix, kindLabel: c.kind,
    };
  }
  if (/hotel|riad|ryad|dar diafa|dar d.?hotes|maison d.?hotes|chambres? d.?hotes|gite|hebergement|residence touristique|auberge|kasbah/.test(sector) || modules.includes("room_catalog")) return {
    ...base, key: "hospitality", title: "Vos chambres", intro: "Présentez chaque chambre ou suite avec sa photo, sa capacité et son prix par nuit. Vos clients les voient sur votre carte et peuvent réserver.",
    types: [{ value: "room", label: "Chambre / suite" }, { value: "service", label: "Service (hammam, dîner, transfert…)" }],
    namePlaceholder: "Ex. Suite Atlas", pricePlaceholder: "Prix par nuit", descriptionPlaceholder: "Lit, vue, salle de bain, petit-déjeuner inclus…",
    photoLabel: "Photo de la chambre", addLabel: "Ajouter à mes chambres", empty: "Aucune chambre pour l’instant. Ajoutez votre première chambre ci-dessus.",
    showCapacity: true, capacityPlaceholder: "Personnes max",
  };
  if (/restaurant|restauration|cafe|coffee shop|snack|cafeteria|fast.?food|tacos|sandwich|creperie|glacier|salon de the|traiteur|pizzeria|boulangerie|patisserie/.test(sector)) {
    const snack = /snack|cafeteria|fast.?food|tacos|sandwich|creperie|glacier|coffee|\bcafe\b|salon de the/.test(sector);
    return {
      ...base, key: "food", title: snack ? "Votre carte" : "Votre menu", intro: "Ajoutez vos plats et boissons avec une photo et le prix en DH. Ils s’affichent sur votre carte NFC dès qu’ils sont publiés.",
      types: [{ value: "menu", label: "Plat / boisson" }],
      namePlaceholder: snack ? "Ex. Tacos poulet XL" : "Ex. Tajine poulet citron", pricePlaceholder: "Prix", descriptionPlaceholder: "Ingrédients, accompagnement, taille…",
      photoLabel: "Photo du plat", addLabel: "Ajouter au menu", empty: "Aucun plat pour l’instant. Ajoutez votre premier plat ci-dessus.",
    };
  }
  if (/spa|hammam|beaute|esthetique|massage|coiffure|barber|barbier|onglerie|maquillage|cosmetique/.test(sector)) {
    const barber = /barber|barbier/.test(sector);
    return {
      ...base, key: "beauty", title: "Vos soins & prestations", intro: "Indiquez la durée et le prix de chaque prestation : vos clients choisissent avant de prendre rendez-vous.",
      types: [{ value: "service", label: "Soin / prestation" }],
      namePlaceholder: barber ? "Ex. Coupe + barbe" : "Ex. Hammam + gommage", pricePlaceholder: "Prix", descriptionPlaceholder: "Ce qui est inclus, produits utilisés…",
      photoLabel: "Photo de la prestation", addLabel: "Ajouter la prestation", empty: "Aucune prestation pour l’instant. Ajoutez votre premier soin ci-dessus.",
      showDuration: true, durationPlaceholder: "Durée (min)",
    };
  }
  const artisan = detectArtisanTrade(sector);
  if (/artisan|menuis|plomb|electric|peintre|peinture|macon|carrel|serrur|climatis|renovation|batiment|travaux|depannage|vitrier|aluminium|bricol/.test(sector)) return {
    ...base, key: "artisan", title: artisan ? "Vos " + artisan.catalogTitle.replace(/^Nos /, "").toLowerCase() + " · " + artisan.label : "Vos interventions", intro: "Listez vos " + (artisan ? artisan.kind.toLowerCase() + "s" : "interventions") + " courantes avec un prix de départ. Pour le reste, vos clients vous demandent un devis gratuit depuis la carte." + (artisan ? " Exemples : " + artisan.examples + "." : ""),
    types: [{ value: "service", label: artisan?.kind ?? "Intervention" }],
    namePlaceholder: artisan?.namePlaceholder ?? "Ex. Débouchage canalisation", pricePlaceholder: "À partir de", descriptionPlaceholder: "Ce qui est inclus, zone d’intervention, délai…",
    photoLabel: "Photo d’une réalisation", addLabel: "Ajouter l’intervention", empty: "Aucune intervention pour l’instant. Ajoutez la première ci-dessus.",
    showDuration: true, durationPlaceholder: "Durée estimée (min)", zeroPrice: "Sur devis", pricePrefix: "dès",
  };
  if (/immobilier|promotion immobiliere|location immobiliere/.test(sector)) return {
    ...base, key: "realestate", title: "Vos biens & projets", intro: "Présentez vos biens ou programmes avec photo et prix. Vos clients planifient une visite depuis la carte.",
    types: [{ value: "service", label: "Bien / projet" }],
    namePlaceholder: "Ex. Appartement 3 pièces – Agdal", pricePlaceholder: "Prix", descriptionPlaceholder: "Surface, chambres, quartier, étage…",
    photoLabel: "Photo du bien", addLabel: "Ajouter le bien", empty: "Aucun bien pour l’instant. Ajoutez le premier ci-dessus.",
  };
  return {
    ...base, key: "generic", title: "Vos prestations", intro: "Ajoutez les prestations qui apparaîtront sur votre carte publique, avec leur prix en DH.",
    types: [{ value: "service", label: "Prestation" }],
    namePlaceholder: "Nom de la prestation", pricePlaceholder: "Prix", descriptionPlaceholder: "Description",
    photoLabel: "Photo de la prestation", addLabel: "Ajouter la prestation", empty: "Aucune prestation pour l’instant. Ajoutez la première ci-dessus.",
    showDuration: true,
  };
}

function CatalogCard({ item, trade, canManage, organizationId }: { item: any; trade: CatalogTrade; canManage: boolean; organizationId: string }) {
  const kind = trade.kindLabel ?? (item.item_type === "room" ? "Chambre" : item.item_type === "menu" ? "Plat" : trade.types.find((t) => t.value === "service")?.label.split(" (")[0] ?? "Prestation");
  const price = Number(item.price) > 0 ? `${trade.pricePrefix ? trade.pricePrefix + " " : ""}${formatDH(item.price)}${item.item_type === "room" ? " / nuit" : ""}` : trade.zeroPrice;
  const meta = [kind, item.duration_minutes ? `${item.duration_minutes} min` : "", item.capacity ? `${item.capacity} pers.` : ""].filter(Boolean).join(" · ");
  return <article className={"flex gap-3 rounded-2xl border p-3 sm:p-4 " + (item.is_active ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50")}>
    {item.image_url ? <img src={item.image_url} alt={item.name} className="h-20 w-20 shrink-0 rounded-xl object-cover"/> : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#0A0703] text-2xl font-black text-[#D7FF08]">{String(item.name || "?").charAt(0).toUpperCase()}</div>}
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2"><h3 className="min-w-0 font-bold leading-snug text-slate-950">{item.name}</h3><span className={"shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black " + (item.is_active ? "bg-[#D7FF08] text-[#0A0703]" : "bg-slate-200 text-slate-600")}>{item.is_active ? "En ligne" : "Masqué"}</span></div>
      <p className="mt-0.5 text-xs text-slate-500">{meta}</p>
      <p className="mt-1 text-base font-black text-[#0A0703]">{price}</p>
      {item.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p>}
      {canManage && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
        <form action={setBusinessCatalogItemVisibility}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="item_type" value={item.item_type}/><input type="hidden" name="is_active" value={item.is_active ? "false" : "true"}/><button className="text-xs font-bold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4">{item.is_active ? "Masquer de la carte" : "Remettre sur la carte"}</button></form>
        <details className="w-full"><summary className="cursor-pointer text-xs font-bold text-slate-600">Modifier</summary>
          <form action={updateBusinessCatalogItem} className="mt-3 space-y-2"><input type="hidden" name="id" value={item.id}/><input type="hidden" name="item_type" value={item.item_type}/><input type="hidden" name="currency" value={item.currency || "MAD"}/>{item.item_type === "room" ? <input type="hidden" name="duration_minutes" value={item.duration_minutes ?? ""}/> : <input type="hidden" name="capacity" value={item.capacity ?? ""}/>}
            <input name="name" required defaultValue={item.name} aria-label="Nom" className={field + " w-full"}/>
            <textarea name="description" defaultValue={item.description || ""} rows={2} aria-label="Description" className={field + " w-full"}/>
            <div className="grid grid-cols-2 gap-2">
              <label className="relative"><input name="price" type="number" min="0" step="0.01" inputMode="decimal" defaultValue={item.price} aria-label="Prix" className={field + " w-full pr-12"}/><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">DH</span></label>
              {item.item_type === "room" ? <input name="capacity" type="number" min="0" defaultValue={item.capacity ?? ""} placeholder="Personnes max" aria-label="Personnes max" className={field}/> : trade.showDuration || item.duration_minutes ? <input name="duration_minutes" type="number" min="0" defaultValue={item.duration_minutes ?? ""} placeholder="Durée (min)" aria-label="Durée" className={field}/> : null}
            </div>
            <MediaImagePicker organizationId={organizationId} name="image_url" initialUrl={item.image_url} label={trade.photoLabel}/>
            <button className="rounded-xl bg-[#0A0703] px-4 py-2.5 text-xs font-black text-[#D7FF08]">Enregistrer</button>
          </form>
          <form action={deleteBusinessCatalogItem} className="mt-3"><input type="hidden" name="id" value={item.id}/><button className="text-xs font-bold text-rose-600">Supprimer définitivement</button></form>
        </details>
      </div>}
    </div>
  </article>;
}
