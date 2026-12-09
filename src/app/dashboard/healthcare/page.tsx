import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ClientKpis } from "@/components/dashboard/client-ui";
import { RequestCard, RequestFilters, pickRequestView } from "@/components/dashboard/request-card";
import { dateTimeLabel, greeting, whatsappLink, type RequestAction } from "@/lib/requests/format";
import { createClient } from "@/lib/supabase/server";
import { MediaImagePicker } from "@/components/dashboard/media-image-picker";
import {
  createHealthcarePractitioner, updateHealthcarePractitioner, setHealthcarePractitionerVisibility,
  createHealthcareLocation,
  createHealthcareAvailability, updateHealthcareAppointmentStatus,
} from "@/app/actions/industry-modules";


const healthLabels:Record<string,string>={pending:"À confirmer",confirmed:"Confirmé",completed:"Patient reçu",rejected:"Refusé",cancelled:"Annulé"};
const healthStatus=(s:string)=>healthLabels[s]??s;
const healthActions=(s:string):RequestAction[]=>s==="pending"?[{status:"confirmed",label:"Confirmer",primary:true},{status:"rejected",label:"Refuser"}]:s==="confirmed"?[{status:"completed",label:"Patient reçu",primary:true},{status:"cancelled",label:"Annuler"}]:[{status:"pending",label:"Rouvrir"}];
const healthMessage=(name:string,org:string,status:string,when:string)=>{const hello=greeting(name,org);if(status==="confirmed")return `${hello} Votre rendez-vous${when?" du "+when:""} est confirmé. Merci d’arriver 10 minutes en avance.`;if(status==="rejected"||status==="cancelled")return `${hello} Nous ne pouvons malheureusement pas maintenir votre rendez-vous${when?" du "+when:""}. Répondez-nous pour choisir un autre créneau.`;if(status==="completed")return `${hello} Merci pour votre visite. Prenez soin de vous !`;return `${hello} Nous avons bien reçu votre demande de rendez-vous${when?" pour le "+when:""}.`;};
const dayNames=["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];

export default async function HealthcarePage({searchParams}:{searchParams:Promise<{vue?:string}>}){
 await connection();
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 const {data:membership}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).limit(1).maybeSingle();
 if(!membership?.organization_id) notFound();
 const organizationId=membership.organization_id;
 const {data:organization}=await supabase.from("organizations").select("name,workspace_config").eq("id",organizationId).maybeSingle();
 const config=(organization?.workspace_config??{}) as {version?:number;modules?:string[]};
 if(config.version&&!config.modules?.includes("doctor_appointments")) notFound();
 const canManage=["organization_admin","manager","super_admin"].includes(String(membership.role));
 const [practitionerResult,serviceResult,locationResult,availabilityResult,appointmentResult]=await Promise.all([
  supabase.from("healthcare_practitioners").select("*").eq("organization_id",organizationId).order("display_order").order("created_at"),
  supabase.from("healthcare_services").select("*").eq("organization_id",organizationId).order("display_order").order("created_at"),
  supabase.from("healthcare_locations").select("*").eq("organization_id",organizationId).order("is_primary",{ascending:false}),
  supabase.from("healthcare_availability_rules").select("*").eq("organization_id",organizationId).order("day_of_week").order("starts_at"),
  supabase.from("healthcare_appointments").select("*").eq("organization_id",organizationId).order("starts_at",{ascending:false}).limit(100),
 ]);
 const practitioners=practitionerResult.data??[];
 const services=serviceResult.data??[];
 const locations=locationResult.data??[];
 const availability=availabilityResult.data??[];
 const appointments=appointmentResult.data??[];
 const pending=appointments.filter((a:any)=>a.status==="pending").length;
 const orgName=String(organization?.name??"");
 const appointmentStatuses=appointments.map((a:any)=>String(a.status));
 const view=pickRequestView((await searchParams).vue,appointmentStatuses);
 const shownAppointments=appointments.filter((a:any)=>view.match(String(a.status)));
 const practitionerName=(id:string|null)=>practitioners.find((p:any)=>p.id===id)?.full_name??"Praticien à attribuer";
 const serviceName=(id:string|null)=>services.find((s:any)=>s.id===id)?.name??"Consultation générale";
 const locationName=(id:string|null)=>locations.find((l:any)=>l.id===id)?.name??"Lieu à confirmer";
 return <div className="mx-auto max-w-7xl space-y-7">
  <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="mt-2 text-3xl font-black text-slate-950">Espace santé</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Gérez votre équipe médicale, les lieux de consultation, les horaires et les rendez-vous des patients.</p></div><a href="/dashboard" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700">Retour au tableau de bord</a></header>
  <ClientKpis items={[{ label: "Praticiens", value: (practitioners.length), note: "Profils actifs" }, { label: "Créneaux", value: (availability.length), note: "Horaires de consultation" }, { label: "Lieux de consultation", value: (locations.length), note: "Cabinets et établissements" }, { label: "Rendez-vous en attente", value: (pending), note: "À confirmer par l’équipe" }]} />
  <section id="rendez-vous" className="space-y-4">
   <div><h2 className="text-xl font-black text-slate-950">Rendez-vous patients</h2><p className="mt-1 text-sm text-slate-500">Confirmez en un geste puis prévenez le patient sur WhatsApp. Aucun diagnostic ni dossier médical n’est stocké ici.</p></div>
   <RequestFilters basePath="/dashboard/healthcare" statuses={appointmentStatuses} active={view.key} extra="#rendez-vous"/>
   <div className="grid gap-3.5 lg:grid-cols-2">{shownAppointments.map((a:any)=>{
    const when=a.starts_at?`${dateTimeLabel(a.starts_at)}${a.ends_at?" – "+new Date(a.ends_at).toLocaleTimeString("fr-FR",{timeZone:"Africa/Casablanca",hour:"2-digit",minute:"2-digit"}):""}`:"";
    return <RequestCard key={a.id} id={a.id} kind={a.consultation_mode==="teleconsultation"?"Téléconsultation":"Rendez-vous au cabinet"} name={a.patient_name} createdAt={a.created_at}
     status={a.status} statusLabel={healthStatus} statuses={["pending","confirmed","completed","rejected","cancelled"]} actions={healthActions(a.status)} formAction={updateHealthcareAppointmentStatus} canManage={canManage}
     highlight={when?{label:"RDV",value:when}:null}
     details={[serviceName(a.service_id),practitioners.length>1||a.practitioner_id?practitionerName(a.practitioner_id):null,a.location_id?locationName(a.location_id):null]}
     phone={a.patient_phone} email={a.patient_email}
     whatsapp={whatsappLink(a.patient_phone,healthMessage(a.patient_name,orgName,a.status,when))}/>;
   })}</div>
   {!shownAppointments.length&&<Empty text={appointments.length?"Aucun rendez-vous dans cet onglet.":"Les rendez-vous demandés depuis votre carte NFC apparaîtront ici."}/>}
  </section>

  {canManage&&<section className="grid gap-5 xl:grid-cols-2">
   <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
    <Heading title="Équipe médicale" description="Créez les profils publics des praticiens. Les comptes d’accès restent séparés de ces profils."/>
    <form action={createHealthcarePractitioner} className="mt-4 grid gap-3 sm:grid-cols-2">
     <input name="full_name" required placeholder="Nom complet du praticien" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"/>
     <input name="professional_title" placeholder="Titre (Dr, Professeur…)" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"/>
     <input name="specialty" placeholder="Spécialité" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"/>
     <input name="languages" placeholder="Langues (français, arabe…)" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"/>
     <textarea name="biography" rows={2} placeholder="Présentation professionnelle" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"/>
     <div className="sm:col-span-2"><MediaImagePicker organizationId={organizationId} name="avatar_url" label="Photo du praticien"/></div>
     <button className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:col-span-2">Ajouter le praticien</button>
    </form>
    <div className="mt-5 space-y-3">{practitioners.map((p:any)=><article key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center gap-3">{p.avatar_url?<img src={p.avatar_url} alt="" className="h-11 w-11 rounded-full object-cover"/>:<div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-sm font-black text-indigo-700">{p.full_name.slice(0,1)}</div>}<div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-900">{p.professional_title? p.professional_title+" ":""}{p.full_name}</p><p className="text-xs text-slate-500">{p.specialty||"Spécialité à renseigner"} · {p.is_public?"Publié":"Masqué"}</p></div></div>{canManage&&<><form action={setHealthcarePractitionerVisibility} className="mt-3"><input type="hidden" name="id" value={p.id}/><input type="hidden" name="is_public" value={p.is_public?"false":"true"}/><button className="text-xs font-bold text-indigo-700">{p.is_public?"Masquer de la carte NFC":"Publier sur la carte NFC"}</button></form><details className="mt-2 border-t border-slate-200 pt-2"><summary className="cursor-pointer text-xs font-bold text-slate-700">Modifier le praticien</summary><form action={updateHealthcarePractitioner} className="mt-3 grid gap-2 sm:grid-cols-2"><input type="hidden" name="id" value={p.id}/><input name="full_name" required defaultValue={p.full_name} placeholder="Nom complet" className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"/><input name="professional_title" defaultValue={p.professional_title||""} placeholder="Titre professionnel" className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="specialty" defaultValue={p.specialty||""} placeholder="Spécialité" className="rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input name="languages" defaultValue={(p.languages||[]).join(", ")} placeholder="Langues" className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"/><textarea name="biography" defaultValue={p.biography||""} rows={2} placeholder="Biographie" className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"/><input name="avatar_url" defaultValue={p.avatar_url||""} placeholder="URL de la photo" className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"/><button className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white sm:col-span-2">Enregistrer</button></form></details></>}</article>)}{!practitioners.length&&<Empty text="Aucun praticien ajouté pour le moment."/>}</div>
   </div>
   <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
    <Heading title="Lieux de consultation" description="Ajoutez vos cabinets, cliniques, centres et lieux de visite."/>
    <form action={createHealthcareLocation} className="mt-4 grid gap-3 sm:grid-cols-2">
     <input name="name" required placeholder="Nom de l’établissement" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"/>
     <input name="address" placeholder="Adresse" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"/>
     <input name="city" placeholder="Ville" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"/><input name="phone" placeholder="Téléphone" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"/>
     <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2"><input type="checkbox" name="is_primary"/> Lieu principal</label>
     <button className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:col-span-2">Ajouter le lieu</button>
    </form>
    <div className="mt-5 space-y-2">{locations.map((l:any)=><div key={l.id} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-bold text-slate-900">{l.name} {l.is_primary&&<span className="ml-1 text-[10px] font-black uppercase text-indigo-600">Principal</span>}</p><p className="mt-1 text-xs text-slate-500">{[l.address,l.city].filter(Boolean).join(", ")||"Adresse à compléter"}</p></div>)}{!locations.length&&<Empty text="Aucun lieu enregistré."/>}</div>
   </div>
  </section>}

  {canManage&&<section className="grid gap-5">
   <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
    <Heading title="Horaires & disponibilités" description="Définissez les créneaux hebdomadaires ou une disponibilité pour une date précise."/>
    <form action={createHealthcareAvailability} className="mt-4 grid gap-3 sm:grid-cols-2">
     <select name="practitioner_id" required className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"><option value="">Choisir un praticien</option>{practitioners.map((p:any)=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
     <select name="location_id" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"><option value="">Lieu (facultatif)</option>{locations.map((l:any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select>
     <select name="day_of_week" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"><option value="1">Lundi</option><option value="2">Mardi</option><option value="3">Mercredi</option><option value="4">Jeudi</option><option value="5">Vendredi</option><option value="6">Samedi</option><option value="0">Dimanche</option></select>
     <input name="specific_date" type="date" aria-label="Date spécifique (facultatif)" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"/>
     <label className="text-xs text-slate-500">Début<input name="starts_at" type="time" required defaultValue="09:00" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 mt-1"/></label>
     <label className="text-xs text-slate-500">Fin<input name="ends_at" type="time" required defaultValue="17:00" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 mt-1"/></label>
     <input name="slot_minutes" type="number" min="5" max="720" defaultValue="30" placeholder="Durée du créneau (min)" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:col-span-2"/>
     <button className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:col-span-2">Enregistrer les disponibilités</button>
    </form>
    <div className="mt-5 space-y-2">{availability.map((a:any)=><div key={a.id} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-bold text-slate-900">{practitionerName(a.practitioner_id)}</p><p className="mt-1 text-xs text-slate-500">{a.specific_date?new Date(a.specific_date+"T12:00:00").toLocaleDateString("fr-FR"):dayNames[a.day_of_week??0]} · {String(a.starts_at).slice(0,5)} – {String(a.ends_at).slice(0,5)} · {a.slot_minutes} min</p></div>)}{!availability.length&&<Empty text="Aucun créneau configuré."/>}</div>
   </div>
  </section>}

  <section className="rounded-2xl border border-blue-100 bg-blue-50 p-4"><p className="text-sm font-bold text-blue-950">Confidentialité des patients</p><p className="mt-1 text-xs leading-5 text-blue-900">Ce module gère les rendez-vous et les coordonnées de contact uniquement. Il n’est pas un dossier médical électronique et ne doit pas être utilisé pour stocker des diagnostics, ordonnances, résultats d’examens ou notes cliniques.</p></section>
 </div>;
}
function Heading({title,description}:{title:string;description:string}){return <div><h2 className="text-lg font-black text-slate-950">{title}</h2><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p></div>}
function Empty({text}:{text:string}){return <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">{text}</p>}
