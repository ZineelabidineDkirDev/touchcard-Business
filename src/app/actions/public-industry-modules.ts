"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { currentSiteUrl } from "@/lib/site-url";
import { notifyNewRequest } from "@/lib/email/new-request";
/** E-mail « nouvelle demande » au client TouchCard, envoyé après la réponse au visiteur. */
async function queueOwnerNotice(organizationId: string, kind: string, customerName: string, details: string[], path: string) {
  const origin = await currentSiteUrl();
  after(() => notifyNewRequest({ organizationId, kind, customerName, details, path, origin }));
}
const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });


function field(data:FormData,key:string,max=500){return String(data.get(key)??"").trim().slice(0,max);}
type BookingResult = { status: "success" | "conflict" | "invalid" | "error" };
async function publishedCard(slug:string){
 if(!/^[a-z0-9-]{2,100}$/i.test(slug)) return null;
 const supabase=await createClient();
 const {data:card}=await supabase.from("cards").select("id,organization_id,slug").eq("slug",slug).eq("is_published",true).maybeSingle();
 if(!card) return null;
 // Abonnement annuel expiré après la grâce : plus de nouvelles demandes en ligne.
 const {data:open}=await supabase.rpc("touchcard_public_business_open",{p_slug:slug});
 if(open===false) return null;
 return {supabase,card};
}
function casablancaLocalToIso(value:string){
 const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
 if(!match) return null;
 const [,year,month,day,hour,minute]=match;
 const desired=Date.UTC(Number(year),Number(month)-1,Number(day),Number(hour),Number(minute));
 let guess=new Date(desired);
 for(let i=0;i<3;i++){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Casablanca",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(guess);
  const get=(type:string)=>Number(parts.find((p)=>p.type===type)?.value||0);
  const observed=Date.UTC(get("year"),get("month")-1,get("day"),get("hour"),get("minute"),get("second"));
  guess=new Date(guess.getTime()+desired-observed);
 }
 return guess.toISOString();
}

export async function submitPublicRentalBooking(data:FormData):Promise<BookingResult>{
 const ctx=await publishedCard(field(data,"card_slug",100));
 if(!ctx) return {status:"invalid"};
 const vehicleId=field(data,"vehicle_id",80);
 const name=field(data,"customer_name",180);
 const phone=field(data,"customer_phone",40);
 const pickup=field(data,"pickup_date",10);
 const returned=field(data,"return_date",10);
 if(!vehicleId||!name||!phone||!/^\d{4}-\d{2}-\d{2}$/.test(pickup)||!/^\d{4}-\d{2}-\d{2}$/.test(returned)||returned<=pickup) return {status:"invalid"};
 const {data:vehicle}=await ctx.supabase.from("rental_vehicles").select("id")
  .eq("id",vehicleId).eq("organization_id",ctx.card.organization_id).eq("is_active",true).eq("is_published",true).maybeSingle();
 if(!vehicle) return {status:"invalid"};
 // Availability and overlap checks are enforced atomically by private database triggers/constraints.
 // The public role intentionally has no SELECT access to customer bookings.
 const locationIds=[field(data,"pickup_location_id",80),field(data,"return_location_id",80)].filter(Boolean);
 if(locationIds.length){
  const {data:locations}=await ctx.supabase.from("rental_locations").select("id")
   .eq("organization_id",ctx.card.organization_id).eq("is_active",true).eq("is_public",true).in("id",locationIds);
  if((locations??[]).length!==new Set(locationIds).size) return {status:"invalid"};
 }
 const {error}=await ctx.supabase.from("rental_bookings").insert({
  organization_id:ctx.card.organization_id,card_id:ctx.card.id,vehicle_id:vehicleId,
  customer_name:name,customer_phone:phone,customer_email:field(data,"customer_email",180)||null,
  pickup_date:pickup,return_date:returned,
  pickup_location_id:field(data,"pickup_location_id",80)||null,
  return_location_id:field(data,"return_location_id",80)||null,
  customer_message:field(data,"customer_message",1000)||null,status:"pending",
 });
 if(error) {
  console.error("Public rental booking failed",error);
  if(error.code==="23P01") return {status:"conflict"};
  return {status:"error"};
 }
 const day=(d:string)=>new Date(d+"T12:00:00Z").toLocaleDateString("fr-FR",{day:"numeric",month:"long"});
 await queueOwnerNotice(ctx.card.organization_id,"Nouvelle demande de location",name,[`Du ${day(pickup)} au ${day(returned)}`,`Tél. ${phone}`],"/dashboard/rentals");
 revalidatePath("/dashboard/rentals");
 return {status:"success"};
}
export async function submitPublicHealthcareAppointment(data:FormData):Promise<BookingResult>{
 const ctx=await publishedCard(field(data,"card_slug",100));
 if(!ctx) return {status:"invalid"};
 const patientName=field(data,"patient_name",180);
 const patientPhone=field(data,"patient_phone",40);
 const localStart=field(data,"starts_at",16);
 const startsAt=casablancaLocalToIso(localStart);
 if(!patientName||!patientPhone||!startsAt||new Date(startsAt).getTime()<=Date.now()) return {status:"invalid"};
 const serviceId=field(data,"service_id",80);
 const practitionerId=field(data,"practitioner_id",80);
 const locationId=field(data,"location_id",80);
 let duration=30;
 let servicePractitionerId:string|null=null;
 if(serviceId){
  const {data:service}=await ctx.supabase.from("healthcare_services").select("id,duration_minutes,practitioner_id")
   .eq("id",serviceId).eq("organization_id",ctx.card.organization_id).eq("is_active",true).eq("is_public",true).maybeSingle();
  if(!service) return {status:"invalid"};
  duration=Number(service.duration_minutes)||30;
  servicePractitionerId=service.practitioner_id;
  if(service.practitioner_id&&practitionerId&&service.practitioner_id!==practitionerId) return {status:"invalid"};
 }
 const resolvedPractitionerId=practitionerId||servicePractitionerId||null;
 if(practitionerId){
  const {data:practitioner}=await ctx.supabase.from("healthcare_practitioners").select("id")
   .eq("id",practitionerId).eq("organization_id",ctx.card.organization_id).eq("is_active",true).eq("is_public",true).maybeSingle();
  if(!practitioner) return {status:"invalid"};
 }
 if(locationId){
  const {data:location}=await ctx.supabase.from("healthcare_locations").select("id")
   .eq("id",locationId).eq("organization_id",ctx.card.organization_id).eq("is_active",true).eq("is_public",true).maybeSingle();
  if(!location) return {status:"invalid"};
 }
 const endAt=new Date(new Date(startsAt).getTime()+duration*60000).toISOString();
 const localDate=localStart.slice(0,10);
 const localStartTime=localStart.slice(11,16);
 const localEndTime=new Date(endAt).toLocaleTimeString("en-GB",{timeZone:"Africa/Casablanca",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const dayOfWeek=new Date(localDate+"T12:00:00Z").getUTCDay();
 const {data:availabilityRules,error:availabilityError}=await ctx.supabase.from("healthcare_availability_rules")
  .select("practitioner_id,location_id,day_of_week,specific_date,starts_at,ends_at,is_available")
  .eq("organization_id",ctx.card.organization_id);
 if(availabilityError){console.error("Healthcare schedule lookup failed",availabilityError);return {status:"error"};}
 if(availabilityRules?.length){
  const practitionerIds=resolvedPractitionerId?[resolvedPractitionerId]:[...new Set(availabilityRules.map((rule:any)=>rule.practitioner_id))];
  const hasAvailableSlot=practitionerIds.some((id:string)=>{
   const practitionerRules=(availabilityRules??[]).filter((rule:any)=>rule.practitioner_id===id);
   const dateRules=practitionerRules.filter((rule:any)=>rule.specific_date===localDate);
   const applicable=dateRules.length?dateRules:practitionerRules.filter((rule:any)=>rule.specific_date===null&&rule.day_of_week===dayOfWeek);
   return applicable.some((rule:any)=>rule.is_available
    &&String(rule.starts_at).slice(0,5)<=localStartTime
    &&String(rule.ends_at).slice(0,5)>=localEndTime
    &&(!locationId||!rule.location_id||rule.location_id===locationId));
  });
  if(!hasAvailableSlot) return {status:"conflict"};
 }
 // PostgreSQL exclusion constraints enforce conflicts without public access to patient records.
 const {error}=await ctx.supabase.from("healthcare_appointments").insert({
  organization_id:ctx.card.organization_id,card_id:ctx.card.id,
  practitioner_id:resolvedPractitionerId,service_id:serviceId||null,location_id:locationId||null,
  patient_name:patientName,patient_phone:patientPhone,
  patient_email:field(data,"patient_email",180)||null,
  starts_at:startsAt,ends_at:endAt,
  consultation_mode:field(data,"consultation_mode",30)||"in_person",status:"pending",
 });
 if(error){
  console.error("Public healthcare appointment failed",error);
  if(error.code==="23P01") return {status:"conflict"};
  return {status:"error"};
 }
 await queueOwnerNotice(ctx.card.organization_id,"Nouveau rendez-vous",patientName,[`Le ${when(startsAt)}`,`Tél. ${patientPhone}`],"/dashboard/healthcare");
 revalidatePath("/dashboard/healthcare");
 return {status:"success"};
}