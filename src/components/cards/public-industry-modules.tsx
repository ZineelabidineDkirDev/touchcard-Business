"use client";

import { useState, useTransition, type CSSProperties, type FormEvent } from "react";
import { submitPublicHealthcareAppointment, submitPublicRentalBooking } from "@/app/actions/public-industry-modules";

type RentalVehicle={id:string;brand:string;model:string;category:string;model_year:number|null;seats:number;transmission:string;fuel_type:string;daily_rate:number;currency:string;description:string|null;image_url:string|null;base_location_id:string|null};
type IndustryLocation={id:string;name:string;city:string|null;address:string|null};
type Practitioner={id:string;full_name:string;professional_title:string|null;specialty:string|null;biography:string|null;avatar_url:string|null;languages:string[]};
type HealthcareService={id:string;name:string;specialty:string|null;description:string|null;duration_minutes:number;price:number|null;currency:string;consultation_mode:string;image_url:string|null;practitioner_id:string|null};
type Availability={id:string;practitioner_id:string;day_of_week:number|null;specific_date:string|null;starts_at:string;ends_at:string;slot_minutes:number};

type BookingFeedback = "success" | "conflict" | "invalid" | "error" | null;
function BookingStatus({status}:{status:BookingFeedback}) {
 if(!status) return null;
 const messages = {
  success: "Votre demande a bien été envoyée. L’établissement doit maintenant la confirmer.",
  conflict: "Ce créneau vient d’être réservé ou n’est plus disponible. Choisissez une autre date ou un autre horaire. Vos informations sont conservées.",
  invalid: "Certaines informations sont manquantes ou ne sont plus valides. Vérifiez le formulaire puis réessayez.",
  error: "Nous n’avons pas pu envoyer votre demande pour le moment. Vos informations sont conservées : réessayez dans quelques instants."
 };
 const success=status==="success";
 return <div role="alert" aria-live="polite" className={`rounded-xl border px-3 py-3 text-xs leading-5 ${success?"border-emerald-200 bg-emerald-50 text-emerald-800":"border-amber-200 bg-amber-50 text-amber-900"}`}>
  <strong className="block">{status==="success"?"Demande envoyée":status==="conflict"?"Créneau indisponible":status==="invalid"?"Informations à vérifier":"Envoi impossible"}</strong>{messages[status]}
 </div>;
}
function PublicHealthcareBookingForm({slug,services,practitioners,locations,button}:{slug:string;services:HealthcareService[];practitioners:Practitioner[];locations:IndustryLocation[];button:React.CSSProperties}) {
 const [status,setStatus]=useState<BookingFeedback>(null);
 const [pending,startTransition]=useTransition();
 function handleSubmit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const form=event.currentTarget;
  const data=new FormData(form);
  startTransition(async()=>{
   try {
    const result=await submitPublicHealthcareAppointment(data);
    setStatus(result.status);
    if(result.status==="success") form.reset();
   } catch {
    setStatus("error");
   }
  });
 }
 return <form onSubmit={handleSubmit} className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
  <input type="hidden" name="card_slug" value={slug}/>
  <BookingStatus status={status}/>
  <select name="service_id" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="">Consultation générale</option>{services.map((s)=><option key={s.id} value={s.id}>{s.name} · {s.duration_minutes} min</option>)}</select>
  <select name="practitioner_id" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="">Praticien (au choix)</option>{practitioners.map((p)=><option key={p.id} value={p.id}>{p.full_name}{p.specialty?" · "+p.specialty:""}</option>)}</select>
  {locations.length>0&&<select name="location_id" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="">Lieu de consultation</option>{locations.map((l)=><option key={l.id} value={l.id}>{l.name}{l.city?" · "+l.city:""}</option>)}</select>}
  <select name="consultation_mode" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="in_person">Au cabinet</option><option value="teleconsultation">Téléconsultation</option><option value="home_visit">À domicile</option></select>
  <label className="block text-[10px] font-semibold text-slate-500">Date et heure souhaitées<input name="starts_at" type="datetime-local" required className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"/></label>
  <input name="patient_name" required placeholder="Nom complet" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"/>
  <div className="grid grid-cols-2 gap-2"><input name="patient_phone" required type="tel" placeholder="Téléphone" className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"/><input name="patient_email" type="email" placeholder="E-mail" className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"/></div>
  <button disabled={pending} className="w-full rounded-xl px-3 py-3 text-xs font-black text-white disabled:cursor-wait disabled:opacity-60" style={button}>{pending?"Vérification…":"Envoyer la demande de rendez-vous"}</button>
  <p className="text-[10px] leading-4 text-slate-400">Votre demande sera transmise à l’établissement. Le rendez-vous n’est confirmé qu’après validation.</p>
 </form>;
}

const CATEGORY:Record<string,string>={economy:"Économique",compact:"Compacte",suv:"SUV / 4x4",premium:"Premium",van:"Utilitaire",luxury:"Luxe"};
const FUEL:Record<string,string>={petrol:"Essence",diesel:"Diesel",hybrid:"Hybride",electric:"Électrique",other:"Autre"};
const fieldCls="h-12 w-full min-w-0 rounded-[14px] bg-[#F4F3EE] px-3.5 text-[14px] text-[#0A0703] outline-none placeholder:text-[#A19D94] focus:ring-2 focus:ring-[#0A0703]";
const money=(value:number,currency:string)=>`${Number(value).toLocaleString("fr-FR")} ${currency==="MAD"?"DH":currency}`;
function darkHex(hex:string){const h=hex.replace("#","");if(h.length!==6)return false;const n=parseInt(h,16);return (0.299*(n>>16&255)+0.587*(n>>8&255)+0.114*(n&255))<110;}
function todayPlus(days:number){const d=new Date();d.setDate(d.getDate()+days);return d.toISOString().slice(0,10);}

/** Illustration de voiture (vue de profil) quand l'agence n'a pas encore mis de photo. La silhouette suit la catégorie. */
const CAR_SHAPES:Record<string,{body:string;glass:string;wheels:[number,number]}>={
 hatch:{body:"M28 104V84q2-11 16-13l50-7 34-25q8-6 19-6h64q14 0 22 10l25 28 22 5q12 3 12 15v23z",glass:"M104 66l28-21q5-4 12-4h22v25zM176 41h22q8 0 13 6l18 19h-53z",wheels:[86,234]},
 sedan:{body:"M18 104V87q2-11 16-13l58-8 34-24q8-6 19-6h58q12 0 20 7l28 24 46 6q12 2 12 14v17z",glass:"M102 68l28-20q5-4 12-4h22v24zM172 44h18q8 0 14 5l22 19h-54z",wheels:[80,246]},
 suv:{body:"M22 106V78q2-12 16-14l40-6 30-30q6-6 16-6h126q10 0 15 8l18 30q14 3 14 16v30z",glass:"M92 60l26-26q4-4 10-4h36v30zM174 30h52q6 0 9 5l15 25h-76z",wheels:[84,240]},
 van:{body:"M20 106V70q0-10 8-16l34-28q6-5 14-5h196q12 0 12 12v73z",glass:"M44 56l28-24q4-3 9-3h33v27zM124 29h56v27h-56zM190 29h56v27h-56z",wheels:[80,236]},
};
const CAR_SHAPE_BY_CATEGORY:Record<string,string>={economy:"hatch",compact:"hatch",suv:"suv",premium:"sedan",luxury:"sedan",van:"van"};
const CAR_COLORS=["#D7FF08","#E4E1D9","#0135B4","#C8C2B4"];
function CarIllustration({category,seed,on}:{category:string;seed:string;on:boolean}){
 const shape=CAR_SHAPES[CAR_SHAPE_BY_CATEGORY[category]??"hatch"];
 const color=CAR_COLORS[[...seed].reduce((n,c)=>n+c.charCodeAt(0),0)%CAR_COLORS.length];
 const ink=on?"#FFFFFF":"#0A0703";
 return <span aria-hidden="true" className="block px-6 pt-5">
  <svg viewBox="0 0 320 132" className="mx-auto block h-32 w-full max-w-[300px]">
   <ellipse cx="160" cy="124" rx="140" ry="6" fill={ink} opacity=".08"/>
   <path d={shape.body} fill={color} stroke={ink} strokeWidth="3" strokeLinejoin="round"/>
   <path d={shape.glass} fill={on?"#2A2620":"#0A0703"} opacity={on?1:.85}/>
   <rect x="276" y="84" width="14" height="6" rx="3" fill={ink} opacity=".5"/>
   {shape.wheels.map((x)=><g key={x}><circle cx={x} cy="106" r="22" fill={ink}/><circle cx={x} cy="106" r="9" fill={on?"#0A0703":"#F4F3EE"}/></g>)}
  </svg>
 </span>;
}

/** Location de voitures : on choisit un véhicule, les dates, et on voit le total estimé avant d'envoyer. */
function RentalSection({slug,vehicles,locations,mark,showRequests}:{slug:string;vehicles:RentalVehicle[];locations:IndustryLocation[];mark:string;showRequests:boolean}){
 const [vehicleId,setVehicleId]=useState(vehicles[0]?.id??"");
 const [pickup,setPickup]=useState("");
 const [returned,setReturned]=useState("");
 const [status,setStatus]=useState<BookingFeedback>(null);
 const [pending,startTransition]=useTransition();
 const chosen=vehicles.find((v)=>v.id===vehicleId);
 const days=pickup&&returned?Math.round((Date.parse(returned)-Date.parse(pickup))/86400000):0;
 function handleSubmit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget;const data=new FormData(form);
  startTransition(async()=>{try{const result=await submitPublicRentalBooking(data);setStatus(result.status);if(result.status==="success"){form.reset();setPickup("");setReturned("");}}catch{setStatus("error");}});
 }
 return <section id="vehicules" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]">
  <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">Nos véhicules</h2><span className="text-xs text-[#6F6B63]">{vehicles.length} véhicule{vehicles.length>1?"s":""}</span></div>
  <div role="radiogroup" aria-label="Véhicule" className="mt-3.5 grid gap-2.5">{vehicles.map((v)=>{
   const on=v.id===vehicleId;
   return <button key={v.id} type="button" role="radio" aria-checked={on} onClick={()=>setVehicleId(v.id)} className={`overflow-hidden rounded-[18px] text-left transition active:scale-[.99] ${on?"bg-[#0A0703] text-white":"bg-[#F4F3EE]"}`}>
    {v.image_url?<img src={v.image_url} alt={v.brand+" "+v.model} loading="lazy" className="h-44 w-full object-cover"/>:<CarIllustration category={v.category} seed={v.id+v.model} on={on}/>}
    <span className="block p-4">
     <span className="flex items-start justify-between gap-3">
      <span className="min-w-0"><span className={`block text-[11px] font-medium uppercase tracking-[.08em] ${on?"text-white/60":"text-[#6F6B63]"}`}>{CATEGORY[v.category]??v.category}</span><span className="mt-0.5 block text-[15px] font-semibold">{v.brand} {v.model}</span></span>
      <span className="shrink-0 text-right"><span className="block text-[17px] font-semibold" style={on?{color:mark}:undefined}>{money(v.daily_rate,v.currency)}</span><span className={`text-[11px] ${on?"text-white/60":"text-[#6F6B63]"}`}>/ jour</span></span>
     </span>
     <span className="mt-3 flex flex-wrap gap-1.5">{[v.model_year?String(v.model_year):null,`${v.seats} places`,v.transmission==="automatic"?"Automatique":"Manuelle",FUEL[v.fuel_type]??v.fuel_type].filter(Boolean).map((t)=><span key={t} className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${on?"bg-white/10 text-white":"bg-white text-[#3D3A34]"}`}>{t}</span>)}</span>
     {v.description&&<span className={`mt-2.5 block text-[12.5px] leading-5 ${on?"text-white/70":"text-[#6F6B63]"}`}>{v.description}</span>}
    </span>
   </button>;})}</div>
  {showRequests&&(status==="success"
   ?<div className="mt-3.5 rounded-[18px] bg-[#0A0703] p-4 text-white"><p className="text-[15px] font-semibold"><span className="text-[#D7FF08]">✓</span> Demande de location envoyée</p><p className="mt-1 text-[13px] text-white/70">L’agence vérifie la disponibilité et vous rappelle pour confirmer.</p></div>
   :<form onSubmit={handleSubmit} className="mt-3.5 grid gap-2">
    <input type="hidden" name="card_slug" value={slug}/><input type="hidden" name="vehicle_id" value={vehicleId}/>
    <p className="text-[13px] font-semibold">{chosen?`Je réserve : ${chosen.brand} ${chosen.model}`:"Je réserve"}</p>
    {status&&<BookingStatus status={status}/>}
    <div className="grid grid-cols-2 gap-2"><label className="grid min-w-0 gap-1 text-xs font-medium text-[#6F6B63]">Départ<input name="pickup_date" type="date" required min={todayPlus(0)} value={pickup} onChange={(e)=>setPickup(e.target.value)} className={fieldCls}/></label><label className="grid min-w-0 gap-1 text-xs font-medium text-[#6F6B63]">Retour<input name="return_date" type="date" required min={pickup||todayPlus(1)} value={returned} onChange={(e)=>setReturned(e.target.value)} className={fieldCls}/></label></div>
    {chosen&&days>0&&<div className="flex items-center justify-between rounded-[14px] bg-[#F4F3EE] px-3.5 py-3"><span className="text-[13px] text-[#6F6B63]">{days} jour{days>1?"s":""} × {money(chosen.daily_rate,chosen.currency)}</span><span className="text-[15px] font-semibold">≈ {money(days*chosen.daily_rate,chosen.currency)}</span></div>}
    {locations.length>0&&<div className="grid grid-cols-2 gap-2"><select name="pickup_location_id" aria-label="Lieu de départ" className={fieldCls}><option value="">Lieu de départ</option>{locations.map((l)=><option key={l.id} value={l.id}>{l.name}{l.city?" · "+l.city:""}</option>)}</select><select name="return_location_id" aria-label="Lieu de retour" className={fieldCls}><option value="">Lieu de retour</option>{locations.map((l)=><option key={l.id} value={l.id}>{l.name}{l.city?" · "+l.city:""}</option>)}</select></div>}
    <input name="customer_name" required placeholder="Nom complet" autoComplete="name" maxLength={180} className={fieldCls}/>
    <input name="customer_phone" required type="tel" placeholder="Téléphone" autoComplete="tel" maxLength={40} className={fieldCls}/>
    <input name="customer_email" type="email" placeholder="E-mail (facultatif)" autoComplete="email" className={fieldCls}/>
    <textarea name="customer_message" rows={2} placeholder="Livraison à l’aéroport, siège bébé… (facultatif)" maxLength={1000} className={`${fieldCls} h-auto py-3`}/>
    <button disabled={pending} className="mt-1 h-12 rounded-full bg-[#0A0703] text-[14px] font-semibold transition active:scale-[.98] disabled:cursor-wait disabled:opacity-60" style={{color:mark}}>{pending?"Vérification…":"Demander la réservation"}</button>
    <p className="text-center text-[11px] text-[#A19D94]">Rien à payer maintenant : l’agence confirme d’abord la disponibilité.</p>
   </form>)}
 </section>;
}

export function PublicIndustryModules({slug,accent,vehicles,rentalLocations,practitioners,services,healthLocations,availability,showCatalog=true,showRequests=true,showRental=true,showHealthcare=true}:{slug:string;accent:string;vehicles:RentalVehicle[];rentalLocations:IndustryLocation[];practitioners:Practitioner[];services:HealthcareService[];healthLocations:IndustryLocation[];availability:Availability[];showCatalog?:boolean;showRequests?:boolean;showRental?:boolean;showHealthcare?:boolean}){
 const button={backgroundColor:accent};
 const mark=darkHex(accent)?"#D7FF08":accent;
 return <>
  {showRental&&showCatalog&&vehicles.length>0&&<RentalSection slug={slug} vehicles={vehicles} locations={rentalLocations} mark={mark} showRequests={showRequests}/>}

  {showHealthcare&&(practitioners.length>0||services.length>0)&&<section className="rounded-2xl bg-white p-4">
   <p className="text-[10px] font-black uppercase tracking-[.16em]" style={{color:accent}}>Santé & consultations</p><h2 className="mt-1 text-lg font-black text-slate-950">Prendre rendez-vous</h2><p className="mt-1 text-xs text-slate-500">Consultez les praticiens et prestations disponibles, puis envoyez une demande.</p>
   {showCatalog&&practitioners.length>0&&<div className="mt-4 space-y-2">{practitioners.map((p)=><div key={p.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">{p.avatar_url?<img src={p.avatar_url} alt={p.full_name} loading="lazy" className="h-12 w-12 rounded-full object-cover"/>:<div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-sm font-black text-indigo-700">{p.full_name.slice(0,1)}</div>}<div className="min-w-0"><p className="text-sm font-bold text-slate-900">{p.professional_title?p.professional_title+" ":""}{p.full_name}</p><p className="text-xs text-slate-500">{p.specialty||"Praticien"}</p>{p.languages?.length>0&&<p className="mt-1 text-[10px] text-slate-400">{p.languages.join(" · ")}</p>}</div></div>)}</div>}
   {showCatalog&&services.length>0&&<div className="mt-4 grid gap-2">{services.map((s)=><div key={s.id} className="flex gap-3 rounded-xl border border-slate-100 p-3">{s.image_url&&<img src={s.image_url} alt={s.name} loading="lazy" className="h-16 w-16 rounded-lg object-cover"/>}<div className="min-w-0 flex-1"><p className="text-xs font-bold text-slate-900">{s.name}</p>{s.description&&<p className="mt-1 text-[11px] leading-4 text-slate-500">{s.description}</p>}<p className="mt-1 text-[10px] text-slate-400">{s.duration_minutes} min · {s.consultation_mode==="teleconsultation"?"Téléconsultation":s.consultation_mode==="home_visit"?"À domicile":"Au cabinet"}</p><p className="mt-1 text-xs font-black" style={{color:accent}}>{s.price===null?"Sur devis":Number(s.price).toLocaleString("fr-MA")+" "+s.currency}</p></div></div>)}</div>}
   {showCatalog&&availability.length>0&&<div className="mt-4 rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-800">Horaires de consultation</p><div className="mt-2 grid grid-cols-2 gap-2">{availability.slice(0,8).map((a)=><div key={a.id} className="text-[10px] text-slate-500"><span className="font-bold text-slate-700">{a.specific_date?new Date(a.specific_date+"T12:00:00").toLocaleDateString("fr-FR"):["Dim.","Lun.","Mar.","Mer.","Jeu.","Ven.","Sam."][a.day_of_week??0]}</span><br/>{String(a.starts_at).slice(0,5)} – {String(a.ends_at).slice(0,5)}</div>)}</div></div>}
   {showRequests&&<details className="mt-4" open><summary className="cursor-pointer rounded-xl px-4 py-3 text-center text-xs font-black text-white" style={button}>Demander un rendez-vous</summary>
    <PublicHealthcareBookingForm slug={slug} services={services} practitioners={practitioners} locations={healthLocations} button={button}/>
   </details>}
  </section>}
 </>;
}
