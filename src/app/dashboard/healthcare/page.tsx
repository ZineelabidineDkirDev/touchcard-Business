import { PaginatedList } from "@/components/dashboard/pagination";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ClientKpis, ClientPageHeader, clientDarkPanel, clientPanel } from "@/components/dashboard/client-ui";
import { RequestCard, RequestFilters, pickRequestView } from "@/components/dashboard/request-card";
import { dateTimeLabel, greeting, whatsappLink, type RequestAction } from "@/lib/requests/format";
import { createClient } from "@/lib/supabase/server";
import { MediaImagePicker } from "@/components/dashboard/media-image-picker";
import {
  createHealthcarePractitioner, updateHealthcarePractitioner, setHealthcarePractitionerVisibility,
  createHealthcareLocation,
  createHealthcareAvailability, updateHealthcareAppointmentStatus, deleteHealthcareAvailability, removeHealthcareLocation,
} from "@/app/actions/industry-modules";


const healthLabels:Record<string,string>={pending:"À confirmer",confirmed:"Confirmé",completed:"Patient reçu",rejected:"Refusé",cancelled:"Annulé"};
const healthStatus=(s:string)=>healthLabels[s]??s;
const healthActions=(s:string):RequestAction[]=>s==="pending"?[{status:"confirmed",label:"Confirmer",primary:true},{status:"rejected",label:"Refuser"}]:s==="confirmed"?[{status:"completed",label:"Patient reçu",primary:true},{status:"cancelled",label:"Annuler"}]:[{status:"pending",label:"Rouvrir"}];
const healthMessage=(name:string,org:string,status:string,when:string)=>{const hello=greeting(name,org);if(status==="confirmed")return `${hello} Votre rendez-vous${when?" du "+when:""} est confirmé. Merci d’arriver 10 minutes en avance.`;if(status==="rejected"||status==="cancelled")return `${hello} Nous ne pouvons malheureusement pas maintenir votre rendez-vous${when?" du "+when:""}. Répondez-nous pour choisir un autre créneau.`;if(status==="completed")return `${hello} Merci pour votre visite. Prenez soin de vous !`;return `${hello} Nous avons bien reçu votre demande de rendez-vous${when?" pour le "+when:""}.`;};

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
 const locations=(locationResult.data??[]).filter((l:any)=>l.is_active!==false);
 const availability=availabilityResult.data??[];
 const appointments=appointmentResult.data??[];
 const pending=appointments.filter((a:any)=>a.status==="pending").length;
 const weekly=availability.filter((r:any)=>!r.specific_date);
 const specific=availability.filter((r:any)=>r.specific_date);
 const slotsFor=(id:string)=>weekly.filter((r:any)=>r.practitioner_id===id).length;
 const setupSteps=[{label:"Ajouter un praticien",done:practitioners.length>0,href:"#equipe"},{label:"Définir ses horaires",done:availability.length>0,href:"#horaires"},{label:"Ajouter un lieu",done:locations.length>0,href:"#lieux"}];
 const orgName=String(organization?.name??"");
 const appointmentStatuses=appointments.map((a:any)=>String(a.status));
 const view=pickRequestView((await searchParams).vue,appointmentStatuses);
 const shownAppointments=appointments.filter((a:any)=>view.match(String(a.status)));
 const practitionerName=(id:string|null)=>practitioners.find((p:any)=>p.id===id)?.full_name??"Praticien à attribuer";
 const serviceName=(id:string|null)=>services.find((s:any)=>s.id===id)?.name??"Consultation générale";
 const locationName=(id:string|null)=>locations.find((l:any)=>l.id===id)?.name??"Lieu à confirmer";
 return <div className="mx-auto max-w-7xl space-y-7">
  <ClientPageHeader title="Espace santé" sub="Vos rendez-vous patients, votre équipe, vos horaires et vos lieux de consultation."/>
  {canManage&&setupSteps.some((st)=>!st.done)&&<section className={`${clientDarkPanel} space-y-3`}>
   <div><p className="text-[11px] font-black uppercase tracking-wider text-[#D7FF08]">Mise en route · {setupSteps.filter((st)=>st.done).length}/3</p><p className="mt-1 text-lg font-semibold">Encore {setupSteps.filter((st)=>!st.done).length} étape{setupSteps.filter((st)=>!st.done).length>1?"s":""} avant que vos patients puissent réserver</p></div>
   <ol className="grid gap-2 sm:grid-cols-3">{setupSteps.map((st,i)=><li key={st.href}><a href={st.href} className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold ${st.done?"bg-white/5 text-white/50":"bg-white/10 text-white hover:bg-white/15"}`}><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${st.done?"bg-[#D7FF08] text-[#0A0703]":"border border-white/30"}`}>{st.done?"✓":i+1}</span>{st.label}</a></li>)}</ol>
  </section>}
  <ClientKpis items={[{ label: "Praticiens", value: (practitioners.length), note: "Profils actifs" }, { label: "Plages horaires", value: (availability.length), note: "Par semaine" }, { label: "Lieux de consultation", value: (locations.length), note: "Cabinets et établissements" }, { label: "À confirmer", value: (pending), note: pending ? "rendez-vous en attente" : "tout est à jour", chip: pending ? "Nouveau" : undefined }]} />
  <section id="rendez-vous" className="space-y-4">
   <div><h2 className="text-xl font-black text-slate-950">Rendez-vous patients</h2><p className="mt-1 text-sm text-slate-500">Confirmez en un geste puis prévenez le patient sur WhatsApp. Aucun diagnostic ni dossier médical n’est stocké ici.</p></div>
   <RequestFilters basePath="/dashboard/healthcare" statuses={appointmentStatuses} active={view.key} extra="#rendez-vous"/>
   <PaginatedList key={view.key} label="rendez-vous" className="grid gap-3.5 lg:grid-cols-2">{shownAppointments.map((a:any)=>{
    const when=a.starts_at?`${dateTimeLabel(a.starts_at)}${a.ends_at?" – "+new Date(a.ends_at).toLocaleTimeString("fr-FR",{timeZone:"Africa/Casablanca",hour:"2-digit",minute:"2-digit"}):""}`:"";
    return <RequestCard key={a.id} id={a.id} kind={a.consultation_mode==="teleconsultation"?"Téléconsultation":"Rendez-vous au cabinet"} name={a.patient_name} createdAt={a.created_at}
     status={a.status} statusLabel={healthStatus} statuses={["pending","confirmed","completed","rejected","cancelled"]} actions={healthActions(a.status)} formAction={updateHealthcareAppointmentStatus} canManage={canManage}
     highlight={when?{label:"RDV",value:when}:null}
     details={[serviceName(a.service_id),practitioners.length>1||a.practitioner_id?practitionerName(a.practitioner_id):null,a.location_id?locationName(a.location_id):null]}
     phone={a.patient_phone} email={a.patient_email}
     whatsapp={whatsappLink(a.patient_phone,healthMessage(a.patient_name,orgName,a.status,when))}/>;
   })}</PaginatedList>
   {!shownAppointments.length&&<Empty text={appointments.length?"Aucun rendez-vous dans cet onglet.":"Les rendez-vous demandés depuis votre carte NFC apparaîtront ici."}/>}
  </section>

  {canManage&&<section id="equipe" className={`${clientPanel} space-y-5`}>
   <Heading title="Équipe médicale" description="Les profils affichés sur votre carte NFC. Les patients choisissent leur praticien au moment de réserver."/>
   <div className="grid gap-3 md:grid-cols-2">{practitioners.map((p:any)=><article key={p.id} className={`rounded-[22px] border p-4 ${p.is_public?"border-[#ECEBE6] bg-white":"border-dashed border-[#D9D6CC] bg-[#FAFAF7]"}`}>
    <div className="flex items-start gap-3">
     {p.avatar_url?<img src={p.avatar_url} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover"/>:<div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0A0703] text-lg font-black text-[#D7FF08]">{initials(p.full_name)}</div>}
     <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2"><p className="font-semibold leading-snug text-[#0A0703]">{p.professional_title?p.professional_title+" ":""}{p.full_name}</p><span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${p.is_public?"bg-[#D7FF08] text-[#0A0703]":"bg-[#ECEBE6] text-[#6F6B63]"}`}>{p.is_public?"En ligne":"Masqué"}</span></div>
      <p className="mt-0.5 text-sm text-[#6F6B63]">{p.specialty||"Spécialité à renseigner"}</p>
      <p className="mt-1 text-xs text-[#6F6B63]">{slotsFor(p.id)?`${slotsFor(p.id)} plage${slotsFor(p.id)>1?"s":""} horaire${slotsFor(p.id)>1?"s":""} par semaine`:"Aucun horaire défini"}{(p.languages??[]).length?" · "+(p.languages??[]).join(", "):""}</p>
     </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#ECEBE6] pt-3">
     <form action={setHealthcarePractitionerVisibility}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="is_public" value={p.is_public?"false":"true"}/><button className={linkBtn}>{p.is_public?"Masquer de la carte":"Remettre sur la carte"}</button></form>
     <details className="w-full"><summary className="cursor-pointer text-xs font-semibold text-[#6F6B63]">Modifier le profil</summary>
      <form action={updateHealthcarePractitioner} className="mt-3 grid gap-2 sm:grid-cols-2"><input type="hidden" name="id" value={p.id}/>
       <input name="full_name" required defaultValue={p.full_name} placeholder="Nom complet" aria-label="Nom complet" className={`${field} sm:col-span-2`}/>
       <input name="professional_title" defaultValue={p.professional_title||""} placeholder="Titre (Dr, Pr…)" aria-label="Titre" className={field}/>
       <input name="specialty" defaultValue={p.specialty||""} placeholder="Spécialité" aria-label="Spécialité" className={field}/>
       <input name="languages" defaultValue={(p.languages||[]).join(", ")} placeholder="Langues" aria-label="Langues" className={`${field} sm:col-span-2`}/>
       <textarea name="biography" defaultValue={p.biography||""} rows={2} placeholder="Présentation" aria-label="Présentation" className={`${field} sm:col-span-2`}/>
       <div className="sm:col-span-2"><MediaImagePicker organizationId={organizationId} name="avatar_url" initialUrl={p.avatar_url||""} label="Photo du praticien"/></div>
       <button className={`${primaryBtn} sm:col-span-2`}>Enregistrer</button>
      </form>
     </details>
    </div>
   </article>)}</div>
   <details open={!practitioners.length} className="rounded-[22px] bg-[#F4F3EE] p-4">
    <summary className="cursor-pointer text-sm font-bold text-[#0A0703]">+ Ajouter un praticien</summary>
    <form action={createHealthcarePractitioner} className="mt-4 grid gap-3 sm:grid-cols-2">
     <input name="full_name" required placeholder="Nom complet (ex. Salma Bennani)" aria-label="Nom complet" className={`${field} sm:col-span-2`}/>
     <input name="professional_title" placeholder="Titre (Dr, Pr…)" aria-label="Titre" className={field}/>
     <input name="specialty" placeholder="Spécialité (ex. Pédiatre)" aria-label="Spécialité" className={field}/>
     <input name="languages" placeholder="Langues (français, arabe, amazigh…)" aria-label="Langues" className={`${field} sm:col-span-2`}/>
     <textarea name="biography" rows={2} placeholder="Présentation courte : parcours, approche, spécialités…" aria-label="Présentation" className={`${field} sm:col-span-2`}/>
     <div className="sm:col-span-2"><MediaImagePicker organizationId={organizationId} name="avatar_url" label="Photo du praticien"/></div>
     <button className={`${primaryBtn} sm:col-span-2`}>Ajouter le praticien</button>
    </form>
   </details>
  </section>}

  {canManage&&<section id="horaires" className={`${clientPanel} space-y-5`}>
   <Heading title="Horaires de consultation" description="La semaine type de chaque praticien. Les patients ne peuvent réserver que sur ces créneaux."/>
   {practitioners.map((p:any)=>{const rules=weekly.filter((r:any)=>r.practitioner_id===p.id);const dated=specific.filter((r:any)=>r.practitioner_id===p.id);return <div key={p.id} className="space-y-2">
    <p className="text-sm font-semibold text-[#0A0703]">{p.professional_title?p.professional_title+" ":""}{p.full_name}</p>
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-7">{WEEK.map((d)=>{const dayRules=rules.filter((r:any)=>Number(r.day_of_week)===d.n);return <div key={d.n} className={`items-center gap-2 rounded-2xl px-3 py-2 sm:flex sm:flex-col sm:items-stretch sm:py-3 ${dayRules.length?"flex bg-[#0A0703] text-white":"hidden bg-[#F4F3EE] text-[#9A968C]"}`}>
     <span className={`w-12 shrink-0 text-xs font-black uppercase tracking-wider sm:w-auto ${dayRules.length?"text-[#D7FF08]":""}`}>{d.short}</span>
     <div className="flex flex-1 flex-wrap gap-1.5 sm:flex-col">{dayRules.length?dayRules.map((r:any)=><RuleChip key={r.id} rule={r} location={r.location_id?locationName(r.location_id):""}/>):<span className="text-xs">Fermé</span>}</div>
    </div>;})}</div>
    {(()=>{const closed=WEEK.filter((d)=>!rules.some((r:any)=>Number(r.day_of_week)===d.n));return closed.length>0&&<p className="text-xs text-[#6F6B63] sm:hidden">{closed.length===7?"Aucun jour ouvert pour l’instant.":"Fermé : "+closed.map((d)=>d.long.toLowerCase()).join(", ")}</p>;})()}
    {dated.length>0&&<div className="flex flex-wrap gap-1.5"><span className="self-center text-xs font-semibold text-[#6F6B63]">Dates exceptionnelles :</span>{dated.map((r:any)=><RuleChip key={r.id} rule={r} light prefix={new Date(r.specific_date+"T12:00:00Z").toLocaleDateString("fr-FR",{day:"numeric",month:"short"})}/>)}</div>}
   </div>;})}
   {!practitioners.length&&<Empty text="Ajoutez d’abord un praticien pour définir ses horaires."/>}
   {practitioners.length>0&&<details open={!availability.length} className="rounded-[22px] bg-[#F4F3EE] p-4">
    <summary className="cursor-pointer text-sm font-bold text-[#0A0703]">+ Ajouter une plage horaire</summary>
    <form action={createHealthcareAvailability} className="mt-4 grid gap-3 sm:grid-cols-2">
     {practitioners.length>1?<select name="practitioner_id" required aria-label="Praticien" className={`${field} sm:col-span-2`}><option value="">Choisir le praticien</option>{practitioners.map((p:any)=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select>:<input type="hidden" name="practitioner_id" value={practitioners[0].id}/>}
     <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">Chaque semaine le<select name="day_of_week" defaultValue="1" className={field}>{WEEK.map((d)=><option key={d.n} value={d.n}>{d.long}</option>)}</select></label>
     <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">Ou seulement le (facultatif)<input name="specific_date" type="date" className={field}/></label>
     <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">De<input name="starts_at" type="time" required defaultValue="09:00" className={field}/></label>
     <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">À<input name="ends_at" type="time" required defaultValue="13:00" className={field}/></label>
     <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">Durée d’une consultation<select name="slot_minutes" defaultValue="30" className={field}>{[15,20,30,45,60,90].map((m)=><option key={m} value={m}>{m} min</option>)}</select></label>
     {locations.length>1?<label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">Lieu<select name="location_id" className={field}><option value="">Lieu principal</option>{locations.map((l:any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>:<span className="hidden sm:block"/>}
     <p className="text-xs text-[#6F6B63] sm:col-span-2">Astuce : pour une journée coupée (9h–13h puis 15h–19h), ajoutez deux plages pour le même jour.</p>
     <button className={`${primaryBtn} sm:col-span-2`}>Ajouter la plage</button>
    </form>
   </details>}
  </section>}

  {canManage&&<section id="lieux" className={`${clientPanel} space-y-5`}>
   <Heading title="Lieux de consultation" description="Cabinet, clinique ou centre : l’adresse s’affiche aux patients avec leur rendez-vous."/>
   <div className="grid gap-3 md:grid-cols-2">{locations.map((l:any)=><div key={l.id} className="flex items-start gap-3 rounded-[22px] border border-[#ECEBE6] p-4">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F3EE]"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg></div>
    <div className="min-w-0 flex-1"><p className="font-semibold text-[#0A0703]">{l.name}{l.is_primary&&<span className="ml-2 rounded-full bg-[#D7FF08] px-2 py-0.5 align-middle text-[10px] font-black">Principal</span>}</p><p className="mt-0.5 text-sm text-[#6F6B63]">{[l.address,l.city].filter(Boolean).join(", ")||"Adresse à compléter"}</p>{l.phone&&<p className="mt-0.5 text-sm text-[#6F6B63]">{l.phone}</p>}
     <form action={removeHealthcareLocation} className="mt-2"><input type="hidden" name="id" value={l.id}/><button className="text-xs font-bold text-[#B42318]">Retirer ce lieu</button></form></div>
   </div>)}</div>
   <details open={!locations.length} className="rounded-[22px] bg-[#F4F3EE] p-4">
    <summary className="cursor-pointer text-sm font-bold text-[#0A0703]">+ Ajouter un lieu</summary>
    <form action={createHealthcareLocation} className="mt-4 grid gap-3 sm:grid-cols-2">
     <input name="name" required placeholder="Nom (ex. Cabinet Dr Bennani)" aria-label="Nom du lieu" className={`${field} sm:col-span-2`}/>
     <input name="address" placeholder="Adresse" aria-label="Adresse" className={`${field} sm:col-span-2`}/>
     <input name="city" placeholder="Ville" aria-label="Ville" className={field}/><input name="phone" placeholder="Téléphone du cabinet" aria-label="Téléphone" className={field}/>
     <label className="flex items-center gap-2 text-sm text-[#3D3A34] sm:col-span-2"><input type="checkbox" name="is_primary" defaultChecked={!locations.length} className="h-4 w-4 accent-[#0A0703]"/> Lieu principal</label>
     <button className={`${primaryBtn} sm:col-span-2`}>Ajouter le lieu</button>
    </form>
   </details>
  </section>}

  <section className="flex items-start gap-3 rounded-[22px] border border-[#ECEBE6] bg-white p-4">
   <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A0703] text-[#D7FF08]"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>
   <div><p className="text-sm font-semibold text-[#0A0703]">Confidentialité des patients</p><p className="mt-0.5 text-xs leading-5 text-[#6F6B63]">Cet espace gère uniquement les rendez-vous et les coordonnées. N’y notez jamais de diagnostic, d’ordonnance ou de résultat d’examen.</p></div>
  </section>
 </div>;
}

const field="h-11 w-full rounded-2xl border-[1.5px] border-[#E2E0D8] bg-white px-3.5 text-sm text-[#0A0703] outline-none transition placeholder:text-[#9A968C] focus:border-[#0A0703] focus:ring-2 focus:ring-[#D7FF08] [&:is(textarea)]:h-auto [&:is(textarea)]:py-3";
const primaryBtn="h-11 rounded-full bg-[#0A0703] px-5 text-sm font-bold text-[#D7FF08] transition hover:-translate-y-0.5";
const linkBtn="text-xs font-bold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4";
const WEEK=[{n:1,short:"Lun",long:"Lundi"},{n:2,short:"Mar",long:"Mardi"},{n:3,short:"Mer",long:"Mercredi"},{n:4,short:"Jeu",long:"Jeudi"},{n:5,short:"Ven",long:"Vendredi"},{n:6,short:"Sam",long:"Samedi"},{n:0,short:"Dim",long:"Dimanche"}];
const initials=(name:string)=>String(name||"?").replace(/^(dr|pr)\.?\s+/i,"").split(/\s+/).slice(0,2).map((w)=>w.charAt(0).toUpperCase()).join("");
const hhmm=(v:string)=>String(v).slice(0,5).replace(/^0/,"").replace(":","h").replace("h00","h");

function RuleChip({rule,location,light,prefix}:{rule:any;location?:string;light?:boolean;prefix?:string}){
 return <span className={`inline-flex items-center gap-1 rounded-full py-0.5 pl-2.5 pr-1 text-xs font-semibold ${light?"bg-[#F4F3EE] text-[#0A0703]":"bg-white/10 text-white"} ${rule.is_available===false?"line-through opacity-50":""}`} title={`${rule.slot_minutes} min par consultation${location?" · "+location:""}`}>
  {prefix?prefix+" · ":""}{hhmm(rule.starts_at)}–{hhmm(rule.ends_at)}
  <form action={deleteHealthcareAvailability} className="inline-flex"><input type="hidden" name="id" value={rule.id}/><button aria-label="Supprimer cette plage" className={`flex h-5 w-5 items-center justify-center rounded-full ${light?"hover:bg-[#E2E0D8]":"hover:bg-white/20"}`}>×</button></form>
 </span>;
}
function Heading({title,description}:{title:string;description:string}){return <div><h2 className="text-xl font-black text-[#0A0703]">{title}</h2><p className="mt-1 text-sm leading-5 text-[#6F6B63]">{description}</p></div>}
function Empty({text}:{text:string}){return <p className="rounded-[22px] border border-dashed border-[#E2E0D8] bg-white px-4 py-6 text-center text-sm text-[#6F6B63]">{text}</p>}
