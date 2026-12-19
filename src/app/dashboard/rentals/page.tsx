import { PaginatedList } from "@/components/dashboard/pagination";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ClientKpis, ClientPageHeader, clientDarkPanel, clientPanel } from "@/components/dashboard/client-ui";
import { RequestCard, RequestFilters, pickRequestView } from "@/components/dashboard/request-card";
import { formatDH, greeting, shortDayLabel, whatsappLink, type RequestAction } from "@/lib/requests/format";
import { createClient } from "@/lib/supabase/server";
import { MediaImagePicker } from "@/components/dashboard/media-image-picker";
import {
  createRentalLocation, createRentalVehicle, updateRentalVehicle, archiveRentalVehicle, createRentalMaintenance,
  setRentalVehiclePublished, updateRentalBookingStatus, updateRentalMaintenanceStatus, removeRentalLocation,
} from "@/app/actions/industry-modules";

const money = (value: number) => formatDH(value);
const rentalLabels: Record<string,string> = { pending: "Nouvelle", confirmed: "Confirmée", active: "Véhicule remis", completed: "Véhicule rendu", rejected: "Refusée", cancelled: "Annulée" };
const rentalStatus = (s: string) => rentalLabels[s] ?? s;
const rentalActions = (s: string): RequestAction[] => s === "pending" ? [{ status: "confirmed", label: "Confirmer", primary: true }, { status: "rejected", label: "Refuser" }]
  : s === "confirmed" ? [{ status: "active", label: "Véhicule remis", primary: true }, { status: "cancelled", label: "Annuler" }]
  : s === "active" ? [{ status: "completed", label: "Véhicule rendu", primary: true }] : [{ status: "pending", label: "Rouvrir" }];
const rentalMessage = (name: string, org: string, status: string, vehicle: string, period: string) => {
  const hello = greeting(name, org);
  if (status === "confirmed") return `${hello} Votre location ${vehicle}${period ? " (" + period + ")" : ""} est confirmée. Pensez à votre permis et votre pièce d’identité.`;
  if (status === "active") return `${hello} Bonne route avec votre ${vehicle} ! Nous restons joignables ici.`;
  if (status === "completed") return `${hello} Merci d’avoir loué chez nous. À bientôt !`;
  if (status === "rejected" || status === "cancelled") return `${hello} Le véhicule ${vehicle} n’est malheureusement pas disponible${period ? " (" + period + ")" : ""}. Voulez-vous une autre proposition ?`;
  return `${hello} Nous avons bien reçu votre demande de location ${vehicle}${period ? " (" + period + ")" : ""}.`;
};

export default async function RentalsPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).limit(1).maybeSingle();
  if (!membership?.organization_id) notFound();
  const organizationId = membership.organization_id;
  const { data: organization } = await supabase.from("organizations").select("name,workspace_config").eq("id",organizationId).maybeSingle();
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[] };
  if (config.version && !config.modules?.includes("car_rental")) notFound();
  const canManage = ["organization_admin","manager","super_admin"].includes(String(membership.role));
  const [vehiclesResult,locationsResult,bookingsResult,maintenanceResult,privateResult] = await Promise.all([
    supabase.from("rental_vehicles").select("*").eq("organization_id",organizationId).order("created_at",{ascending:false}),
    supabase.from("rental_locations").select("*").eq("organization_id",organizationId).order("is_primary",{ascending:false}),
    supabase.from("rental_bookings").select("*").eq("organization_id",organizationId).order("created_at",{ascending:false}).limit(100),
    supabase.from("rental_maintenance").select("*").eq("organization_id",organizationId).order("scheduled_start"),
    canManage ? supabase.from("rental_vehicle_private").select("*").eq("organization_id",organizationId) : Promise.resolve({data:[] as any[]}),
  ]);
  const allVehicles = vehiclesResult.data ?? [];
  const vehicles = allVehicles.filter((vehicle: any) => vehicle.is_active !== false);
  const archivedVehiclesCount = allVehicles.length - vehicles.length;
  const locations = (locationsResult.data ?? []).filter((l:any)=>l.is_active!==false);
  const bookings = bookingsResult.data ?? [];
  const maintenance = maintenanceResult.data ?? [];
  const privateByVehicle = new Map((privateResult.data ?? []).map((item:any)=>[item.vehicle_id,item]));
  const locationName = (id:string|null) => locations.find((location:any)=>location.id===id)?.name ?? "Non renseigné";
  const pending = bookings.filter((booking:any)=>booking.status==="pending").length;
  const orgName = String(organization?.name ?? "");
  const bookingStatuses = bookings.map((booking:any)=>String(booking.status));
  const view = pickRequestView((await searchParams).vue, bookingStatuses);
  const shownBookings = bookings.filter((booking:any)=>view.match(String(booking.status)));
  const activeMaintenance = maintenance.filter((item:any)=>["planned","in_progress"].includes(item.status)).length;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });
  const availability = (vehicleId: string): { tone: "free" | "rented" | "shop"; label: string } => {
    const shop = maintenance.find((m:any)=>m.vehicle_id===vehicleId && ["planned","in_progress"].includes(m.status) && m.scheduled_start<=today && m.scheduled_end>=today);
    if (shop) return { tone: "shop", label: "À l’atelier" };
    const rent = bookings.find((b:any)=>b.vehicle_id===vehicleId && ["confirmed","active"].includes(b.status) && b.pickup_date<=today && b.return_date>=today);
    if (rent) return { tone: "rented", label: "Loué jusqu’au " + shortDayLabel(rent.return_date) };
    return { tone: "free", label: "Disponible" };
  };
  const setupSteps = [{ label: "Ajouter une agence", done: locations.length > 0, href: "#agences" }, { label: "Ajouter un véhicule", done: vehicles.length > 0, href: "#flotte" }, { label: "Publier un véhicule", done: vehicles.some((v:any)=>v.is_published), href: "#flotte" }];

  return <div className="mx-auto max-w-7xl space-y-7">
    <ClientPageHeader title="Location de voitures" sub="Vos demandes de location, votre flotte, vos agences et l’entretien des véhicules."/>
    {canManage&&setupSteps.some((st)=>!st.done)&&<section className={`${clientDarkPanel} space-y-3`}>
      <div><p className="text-[11px] font-black uppercase tracking-wider text-[#D7FF08]">Mise en route · {setupSteps.filter((st)=>st.done).length}/3</p><p className="mt-1 text-lg font-semibold">Encore {setupSteps.filter((st)=>!st.done).length} étape{setupSteps.filter((st)=>!st.done).length>1?"s":""} avant de recevoir des demandes de location</p></div>
      <ol className="grid gap-2 sm:grid-cols-3">{setupSteps.map((st,i)=><li key={st.href}><a href={st.href} className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold ${st.done?"bg-white/5 text-white/50":"bg-white/10 text-white hover:bg-white/15"}`}><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${st.done?"bg-[#D7FF08] text-[#0A0703]":"border border-white/30"}`}>{st.done?"✓":i+1}</span>{st.label}</a></li>)}</ol>
    </section>}

    <ClientKpis items={[{ label: "À traiter", value: pending, note: pending ? "demandes en attente" : "tout est à jour", chip: pending ? "Nouveau" : undefined }, { label: "Disponibles aujourd’hui", value: vehicles.filter((v:any)=>availability(v.id).tone==="free").length, note: `sur ${vehicles.length} véhicule${vehicles.length>1?"s":""}` }, { label: "En location", value: vehicles.filter((v:any)=>availability(v.id).tone==="rented").length, note: "en ce moment" }, { label: "À l’atelier", value: activeMaintenance, note: activeMaintenance ? "entretiens planifiés ou en cours" : "aucun entretien prévu" }]} />

    <section id="locations" className="space-y-4">
      <div><h2 className="text-xl font-black text-slate-950">Demandes de location</h2><p className="mt-1 text-sm text-slate-500">Confirmez, remettez puis récupérez le véhicule en un geste. Deux locations confirmées ne peuvent pas se chevaucher sur le même véhicule.</p></div>
      <RequestFilters basePath="/dashboard/rentals" statuses={bookingStatuses} active={view.key} extra="#locations"/>
      <PaginatedList key={view.key} label="locations" className="grid gap-3.5 lg:grid-cols-2">{shownBookings.map((booking:any)=>{
        const vehicle = allVehicles.find((v:any)=>v.id===booking.vehicle_id);
        const vehicleName = vehicle ? `${vehicle.brand ?? ""} ${vehicle.model ?? ""}`.trim() : "Véhicule";
        const days = booking.pickup_date && booking.return_date ? Math.max(1, Math.round((Date.parse(booking.return_date) - Date.parse(booking.pickup_date)) / 86400000)) : 0;
        const period = booking.pickup_date ? `${shortDayLabel(booking.pickup_date)}${booking.return_date ? " → " + shortDayLabel(booking.return_date) : ""}` : "";
        return <RequestCard key={booking.id} id={booking.id} kind={vehicleName} name={booking.customer_name} createdAt={booking.created_at}
          status={booking.status} statusLabel={rentalStatus} statuses={["pending","confirmed","active","completed","rejected","cancelled"]} actions={rentalActions(booking.status)} formAction={updateRentalBookingStatus} canManage={canManage}
          highlight={period ? { label: days ? `${days} jour${days > 1 ? "s" : ""}` : "Dates", value: period } : null}
          details={[Number(booking.total_amount) > 0 ? formatDH(booking.total_amount) : null, booking.pickup_location_id ? "Départ : " + locationName(booking.pickup_location_id) : null, booking.return_location_id && booking.return_location_id !== booking.pickup_location_id ? "Retour : " + locationName(booking.return_location_id) : null]}
          message={booking.customer_message} phone={booking.customer_phone} email={booking.customer_email}
          whatsapp={whatsappLink(booking.customer_phone, rentalMessage(booking.customer_name, orgName, booking.status, vehicleName, period))}/>;
      })}</PaginatedList>
      {!shownBookings.length && <Empty text={bookings.length ? "Aucune demande dans cet onglet." : "Les demandes de location reçues depuis votre carte apparaîtront ici."}/>}
    </section>

    <section id="flotte" className={`${clientPanel} space-y-5`}>
      <Heading title="Votre flotte" description="Publiez un véhicule pour le proposer sur votre carte NFC. Les informations administratives restent privées."/>
      <PaginatedList label="véhicules" className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">{vehicles.map((vehicle:any)=>{
        const privateInfo:any=privateByVehicle.get(vehicle.id);
        const state=availability(vehicle.id);
        return <article key={vehicle.id} className={`overflow-hidden rounded-[22px] border ${vehicle.is_published?"border-[#ECEBE6] bg-white":"border-dashed border-[#D9D6CC] bg-[#FAFAF7]"}`}>
          <div className="relative">
            {vehicle.image_url?<img src={vehicle.image_url} alt={vehicle.brand+" "+vehicle.model} className="h-40 w-full object-cover"/>:<div className="flex h-40 items-center justify-center bg-[#0A0703] text-[#D7FF08]"><CarIcon/></div>}
            <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-black ${state.tone==="free"?"bg-[#D7FF08] text-[#0A0703]":state.tone==="rented"?"bg-white text-[#0A0703] shadow-sm":"bg-[#FFF1E0] text-[#8A4B00]"}`}>{state.label}</span>
            {!vehicle.is_published&&<span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-black text-[#6F6B63]">Masqué</span>}
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate font-semibold text-[#0A0703]">{vehicle.brand} {vehicle.model}</h3><p className="mt-0.5 text-xs text-[#6F6B63]">{CATEGORY[vehicle.category]??vehicle.category}{vehicle.model_year?" · "+vehicle.model_year:""}</p></div><p className="shrink-0 text-right text-lg font-black text-[#0A0703]">{money(vehicle.daily_rate)}<span className="block text-[11px] font-semibold text-[#6F6B63]">par jour</span></p></div>
            <ul className="flex flex-wrap gap-1.5">{[`${vehicle.seats} places`, vehicle.transmission==="automatic"?"Automatique":"Manuelle", FUEL[vehicle.fuel_type]??null, vehicle.base_location_id?locationName(vehicle.base_location_id):null].filter(Boolean).map((t)=><li key={String(t)} className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-xs font-semibold text-[#3D3A34]">{t}</li>)}</ul>
            {privateInfo&&(privateInfo.registration_number||privateInfo.current_mileage)&&<p className="flex items-center gap-1.5 text-xs text-[#6F6B63]"><LockIcon/>{privateInfo.registration_number||"Immatriculation —"}{privateInfo.current_mileage?" · "+Number(privateInfo.current_mileage).toLocaleString("fr-FR").replace(/[  ]/g," ")+" km":""}</p>}
            {canManage&&<div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#ECEBE6] pt-3">
              <form action={setRentalVehiclePublished}><input type="hidden" name="id" value={vehicle.id}/><input type="hidden" name="is_published" value={vehicle.is_published?"false":"true"}/><button className={vehicle.is_published?linkBtn:"h-9 rounded-full bg-[#0A0703] px-4 text-xs font-bold text-[#D7FF08]"}>{vehicle.is_published?"Masquer de la carte":"Publier sur la carte"}</button></form>
              <details className="w-full"><summary className="cursor-pointer text-xs font-semibold text-[#6F6B63]">Modifier le véhicule</summary>
                <form action={updateRentalVehicle} className="mt-3 grid gap-2 sm:grid-cols-2"><input type="hidden" name="id" value={vehicle.id}/><input type="hidden" name="currency" value="MAD"/>
                  <input name="brand" required defaultValue={vehicle.brand} placeholder="Marque" aria-label="Marque" className={field}/>
                  <input name="model" required defaultValue={vehicle.model} placeholder="Modèle" aria-label="Modèle" className={field}/>
                  <select name="category" defaultValue={vehicle.category} aria-label="Catégorie" className={field}>{Object.entries(CATEGORY).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
                  <input name="model_year" type="number" defaultValue={vehicle.model_year||""} placeholder="Année" aria-label="Année" className={field}/>
                  <select name="transmission" defaultValue={vehicle.transmission} aria-label="Boîte" className={field}><option value="manual">Manuelle</option><option value="automatic">Automatique</option><option value="other">Autre</option></select>
                  <select name="fuel_type" defaultValue={vehicle.fuel_type} aria-label="Carburant" className={field}>{Object.entries(FUEL).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
                  <input name="seats" type="number" min="1" defaultValue={vehicle.seats} placeholder="Places" aria-label="Places" className={field}/>
                  <PriceInput defaultValue={vehicle.daily_rate}/>
                  <select name="base_location_id" defaultValue={vehicle.base_location_id||""} aria-label="Agence" className={`${field} sm:col-span-2`}><option value="">Sans agence</option>{locations.map((l:any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select>
                  <textarea name="description" defaultValue={vehicle.description||""} rows={2} placeholder="Description publique" aria-label="Description" className={`${field} sm:col-span-2`}/>
                  <div className="sm:col-span-2"><MediaImagePicker organizationId={organizationId} name="image_url" initialUrl={vehicle.image_url||""} label="Photo du véhicule"/></div>
                  <button className={`${primaryBtn} sm:col-span-2`}>Enregistrer</button>
                </form>
                <form action={archiveRentalVehicle} className="mt-3"><input type="hidden" name="id" value={vehicle.id}/><button className="text-xs font-bold text-[#B42318]">Retirer de la flotte (l’historique est conservé)</button></form>
              </details>
            </div>}
          </div>
        </article>;
      })}</PaginatedList>
      {!vehicles.length&&<Empty text="Ajoutez votre premier véhicule pour le proposer sur votre carte."/>}
      {archivedVehiclesCount>0&&<p className="text-xs text-[#6F6B63]">{archivedVehiclesCount} véhicule{archivedVehiclesCount>1?"s":""} retiré{archivedVehiclesCount>1?"s":""} de la flotte (historique conservé).</p>}
      {canManage&&<details open={!vehicles.length} className="rounded-[22px] bg-[#F4F3EE] p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#0A0703]">+ Ajouter un véhicule</summary>
        <form action={createRentalVehicle} className="mt-4 grid gap-3 sm:grid-cols-2"><input type="hidden" name="currency" value="MAD"/>
          <input name="brand" required placeholder="Marque (ex. Dacia)" aria-label="Marque" className={field}/>
          <input name="model" required placeholder="Modèle (ex. Duster)" aria-label="Modèle" className={field}/>
          <select name="category" aria-label="Catégorie" className={field}>{Object.entries(CATEGORY).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
          <input name="model_year" type="number" min="1950" max="2100" placeholder="Année" aria-label="Année" className={field}/>
          <select name="transmission" aria-label="Boîte" className={field}><option value="manual">Manuelle</option><option value="automatic">Automatique</option><option value="other">Autre</option></select>
          <select name="fuel_type" defaultValue="diesel" aria-label="Carburant" className={field}>{Object.entries(FUEL).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
          <input name="seats" type="number" min="1" max="60" defaultValue="5" placeholder="Places" aria-label="Places" className={field}/>
          <PriceInput/>
          {locations.length>0&&<select name="base_location_id" defaultValue={locations.length===1?locations[0].id:""} aria-label="Agence" className={`${field} sm:col-span-2`}><option value="">Agence de rattachement (facultatif)</option>{locations.map((l:any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select>}
          <textarea name="description" rows={2} placeholder="Description visible par les clients : climatisation, GPS, kilométrage illimité…" aria-label="Description" className={`${field} sm:col-span-2`}/>
          <div className="sm:col-span-2"><MediaImagePicker organizationId={organizationId} name="image_url" label="Photo du véhicule"/></div>
          <div className="rounded-2xl border border-[#E2E0D8] bg-white p-3 sm:col-span-2"><p className="flex items-center gap-1.5 text-xs font-bold text-[#0A0703]"><LockIcon/>Informations privées, jamais affichées aux clients</p><div className="mt-2 grid gap-2 sm:grid-cols-3"><input name="registration_number" placeholder="Immatriculation" aria-label="Immatriculation" className={field}/><input name="vin" placeholder="Numéro de châssis (VIN)" aria-label="VIN" className={field}/><input name="current_mileage" type="number" min="0" placeholder="Kilométrage" aria-label="Kilométrage" className={field}/></div></div>
          <button className={`${primaryBtn} sm:col-span-2`}>Ajouter le véhicule</button>
        </form>
      </details>}
    </section>

    {canManage&&<section id="agences" className={`${clientPanel} space-y-5`}>
      <Heading title="Agences & points de retrait" description="Les lieux où vos clients récupèrent et rendent le véhicule."/>
      <div className="grid gap-3 md:grid-cols-2">{locations.map((l:any)=><div key={l.id} className="flex items-start gap-3 rounded-[22px] border border-[#ECEBE6] p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F3EE]"><PinIcon/></div>
        <div className="min-w-0 flex-1"><p className="font-semibold text-[#0A0703]">{l.name}{l.is_primary&&<span className="ml-2 rounded-full bg-[#D7FF08] px-2 py-0.5 align-middle text-[10px] font-black">Principale</span>}</p><p className="mt-0.5 text-sm text-[#6F6B63]">{[l.address,l.city].filter(Boolean).join(", ")||"Adresse à compléter"}</p>{l.phone&&<p className="mt-0.5 text-sm text-[#6F6B63]">{l.phone}</p>}<p className="mt-0.5 text-xs text-[#6F6B63]">{vehicles.filter((v:any)=>v.base_location_id===l.id).length} véhicule(s) rattaché(s)</p>
          <form action={removeRentalLocation} className="mt-2"><input type="hidden" name="id" value={l.id}/><button className="text-xs font-bold text-[#B42318]">Retirer cette agence</button></form></div>
      </div>)}</div>
      <details open={!locations.length} className="rounded-[22px] bg-[#F4F3EE] p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#0A0703]">+ Ajouter une agence</summary>
        <form action={createRentalLocation} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="Nom (ex. Aéroport Mohammed V)" aria-label="Nom de l’agence" className={`${field} sm:col-span-2`}/>
          <input name="address" placeholder="Adresse" aria-label="Adresse" className={`${field} sm:col-span-2`}/>
          <input name="city" placeholder="Ville" aria-label="Ville" className={field}/><input name="phone" placeholder="Téléphone de l’agence" aria-label="Téléphone" className={field}/>
          <label className="flex items-center gap-2 text-sm text-[#3D3A34] sm:col-span-2"><input type="checkbox" name="is_primary" defaultChecked={!locations.length} className="h-4 w-4 accent-[#0A0703]"/> Agence principale</label>
          <button className={`${primaryBtn} sm:col-span-2`}>Ajouter l’agence</button>
        </form>
      </details>
    </section>}

    {canManage&&<section id="entretien" className={`${clientPanel} space-y-5`}>
      <Heading title="Entretien & vidanges" description="Un véhicule à l’atelier ne peut pas être confirmé à la location sur ces dates."/>
      <div className="grid gap-3 md:grid-cols-2">{[...maintenance].sort((a:any,b:any)=>Number(["completed","cancelled"].includes(a.status))-Number(["completed","cancelled"].includes(b.status))).map((item:any)=>{const v=allVehicles.find((x:any)=>x.id===item.vehicle_id);const done=["completed","cancelled"].includes(item.status);return <div key={item.id} className={`rounded-[22px] border p-4 ${done?"border-[#ECEBE6] bg-[#FAFAF7] opacity-70":"border-[#ECEBE6] bg-white"}`}>
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-[11px] font-black uppercase tracking-wider text-[#6F6B63]">{MAINTENANCE[item.maintenance_type]??"Entretien"} · {v?`${v.brand} ${v.model}`:"Véhicule"}</p><p className="mt-0.5 font-semibold text-[#0A0703]">{item.title}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${item.status==="in_progress"?"bg-[#0A0703] text-white":item.status==="planned"?"bg-[#FFF1E0] text-[#8A4B00]":"bg-[#ECEBE6] text-[#6F6B63]"}`}>{MAINT_STATUS[item.status]??item.status}</span></div>
        <p className="mt-2 text-sm text-[#3D3A34]">{shortDayLabel(item.scheduled_start)}{item.scheduled_end&&item.scheduled_end!==item.scheduled_start?" → "+shortDayLabel(item.scheduled_end):""}</p>
        {(item.next_due_mileage||item.next_due_date)&&<p className="mt-1 text-xs text-[#6F6B63]">Prochaine échéance : {[item.next_due_mileage?Number(item.next_due_mileage).toLocaleString("fr-FR").replace(/[  ]/g," ")+" km":null,item.next_due_date?shortDayLabel(item.next_due_date):null].filter(Boolean).join(" ou ")}</p>}
        {item.description&&<p className="mt-1 text-xs text-[#6F6B63]">{item.description}</p>}
        {!done&&<div className="mt-3 flex flex-wrap gap-2 border-t border-[#ECEBE6] pt-3">{(item.status==="planned"?[{s:"in_progress",l:"Véhicule à l’atelier",p:true},{s:"cancelled",l:"Annuler"}]:[{s:"completed",l:"Terminé, véhicule dispo",p:true}]).map((a)=><form key={a.s} action={updateRentalMaintenanceStatus}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="status" value={a.s}/><button className={a.p?"h-9 rounded-full bg-[#0A0703] px-4 text-xs font-bold text-[#D7FF08]":"h-9 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-4 text-xs font-bold text-[#0A0703]"}>{a.l}</button></form>)}</div>}
      </div>;})}</div>
      {!maintenance.length&&<Empty text="Aucun entretien planifié."/>}
      {vehicles.length>0&&<details className="rounded-[22px] bg-[#F4F3EE] p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#0A0703]">+ Planifier un entretien</summary>
        <form action={createRentalMaintenance} className="mt-4 grid gap-3 sm:grid-cols-2">
          <select name="vehicle_id" required aria-label="Véhicule" className={field}>{vehicles.length>1&&<option value="">Choisir le véhicule</option>}{vehicles.map((v:any)=><option key={v.id} value={v.id}>{v.brand} {v.model}</option>)}</select>
          <select name="maintenance_type" aria-label="Type" className={field}>{Object.entries(MAINTENANCE).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
          <input name="title" required placeholder="Intitulé (ex. Vidange + filtres)" aria-label="Intitulé" className={`${field} sm:col-span-2`}/>
          <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">Du<input name="scheduled_start" type="date" required className={field}/></label>
          <label className="grid gap-1 text-xs font-semibold text-[#6F6B63]">Au<input name="scheduled_end" type="date" required className={field}/></label>
          <input name="current_mileage" type="number" min="0" placeholder="Kilométrage actuel" aria-label="Kilométrage actuel" className={field}/>
          <input name="next_due_mileage" type="number" min="0" placeholder="Prochaine échéance (km)" aria-label="Prochaine échéance en km" className={field}/>
          <label className="grid gap-1 text-xs font-semibold text-[#6F6B63] sm:col-span-2">Ou prochaine échéance le<input name="next_due_date" type="date" className={field}/></label>
          <textarea name="description" rows={2} placeholder="Notes (garage, pièces…)" aria-label="Notes" className={`${field} sm:col-span-2`}/>
          <button className={`${primaryBtn} sm:col-span-2`}>Planifier</button>
        </form>
      </details>}
    </section>}
  </div>;
}

const field="h-11 w-full rounded-2xl border-[1.5px] border-[#E2E0D8] bg-white px-3.5 text-sm text-[#0A0703] outline-none transition placeholder:text-[#9A968C] focus:border-[#0A0703] focus:ring-2 focus:ring-[#D7FF08] [&:is(textarea)]:h-auto [&:is(textarea)]:py-3";
const primaryBtn="h-11 rounded-full bg-[#0A0703] px-5 text-sm font-bold text-[#D7FF08] transition hover:-translate-y-0.5";
const linkBtn="text-xs font-bold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4";
const CATEGORY:Record<string,string>={economy:"Économique",compact:"Compacte",suv:"SUV / 4x4",premium:"Premium",van:"Utilitaire / Van",luxury:"Luxe"};
const FUEL:Record<string,string>={petrol:"Essence",diesel:"Diesel",hybrid:"Hybride",electric:"Électrique",other:"Autre"};
const MAINTENANCE:Record<string,string>={oil_change:"Vidange",service:"Entretien périodique",repair:"Réparation",inspection:"Contrôle technique",tires:"Pneus",insurance:"Assurance",other:"Autre"};
const MAINT_STATUS:Record<string,string>={planned:"Planifié",in_progress:"À l’atelier",completed:"Terminé",cancelled:"Annulé"};

function PriceInput({defaultValue}:{defaultValue?:number}){return <label className="relative"><input name="daily_rate" required type="number" min="0" step="0.01" inputMode="decimal" defaultValue={defaultValue} placeholder="Prix par jour" aria-label="Prix par jour" className={`${field} pr-12`}/><span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-[#9A968C]">DH</span></label>;}
function Heading({title,description}:{title:string;description:string}){return <div><h2 className="text-xl font-black text-[#0A0703]">{title}</h2><p className="mt-1 text-sm leading-5 text-[#6F6B63]">{description}</p></div>;}
function Empty({text}:{text:string}){return <p className="rounded-[22px] border border-dashed border-[#E2E0D8] bg-white px-4 py-6 text-center text-sm text-[#6F6B63]">{text}</p>;}
function CarIcon(){return <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 17h14M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13v4a1 1 0 0 1-1 1h-1.5M3 13v4a1 1 0 0 0 1 1h1.5M3 13h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg>;}
function PinIcon(){return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>;}
function LockIcon(){return <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>;}
