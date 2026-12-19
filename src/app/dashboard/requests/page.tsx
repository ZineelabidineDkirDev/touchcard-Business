import { PaginatedList } from "@/components/dashboard/pagination";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateWorkspaceRequestStatus } from "@/app/actions/workspace-requests";
import { ClientEmpty, ClientKpis, ClientPageHeader } from "@/components/dashboard/client-ui";
import { RequestCard, RequestFilters, pickRequestView } from "@/components/dashboard/request-card";
import { dateTimeLabel, dayLabel, formatDH, greeting, whatsappLink } from "@/lib/requests/format";

type Status = "pending" | "confirmed" | "in_progress" | "completed" | "rejected" | "cancelled";
type Trade = "food" | "hospitality" | "beauty" | "artisan" | "realestate" | "generic";
type RequestItem = { product_id: string; name: string; quantity: number; unit_price: number; line_total: number };

const STATUSES: Status[] = ["pending", "confirmed", "in_progress", "completed", "rejected", "cancelled"];

/** Métier du client, mêmes règles que la carte publique et le catalogue. */
function detectTrade(text: string, modules: string[]): Trade {
  if (/hotel|riad|ryad|dar diafa|dar d.?hotes|maison d.?hotes|chambres? d.?hotes|gite|hebergement|residence touristique|auberge|kasbah/.test(text) || modules.includes("room_catalog")) return "hospitality";
  if (/restaurant|restauration|cafe|coffee shop|snack|cafeteria|fast.?food|tacos|sandwich|creperie|glacier|salon de the|traiteur|pizzeria|boulangerie|patisserie/.test(text)) return "food";
  if (/spa|hammam|beaute|esthetique|massage|coiffure|barber|barbier|onglerie|maquillage|cosmetique/.test(text)) return "beauty";
  if (/artisan|menuis|plomb|electric|peintre|peinture|macon|carrel|serrur|climatis|renovation|batiment|travaux|depannage|vitrier|aluminium|bricol/.test(text)) return "artisan";
  if (/immobilier|promotion immobiliere|location immobiliere/.test(text)) return "realestate";
  return "generic";
}

const BOOKING_LABEL: Record<Trade, string> = {
  food: "Réservation de table", hospitality: "Réservation de chambre", beauty: "Rendez-vous",
  artisan: "Demande d’intervention", realestate: "Demande de visite", generic: "Réservation",
};

function typeLabel(type: string, trade: Trade) {
  return type === "order" ? "Commande" : type === "quote" ? "Demande de devis" : type === "booking" ? BOOKING_LABEL[trade] : type;
}

function statusLabel(status: string, type: string) {
  if (type === "order") return ({ pending: "Nouvelle", confirmed: "Acceptée", in_progress: "En préparation", completed: "Prête / livrée", rejected: "Refusée", cancelled: "Annulée" } as Record<string, string>)[status] ?? status;
  if (type === "quote") return ({ pending: "Nouvelle", confirmed: "Acceptée", in_progress: "Devis en cours", completed: "Devis envoyé", rejected: "Refusée", cancelled: "Annulée" } as Record<string, string>)[status] ?? status;
  return ({ pending: "Nouvelle", confirmed: "Confirmée", in_progress: "En cours", completed: "Terminée", rejected: "Refusée", cancelled: "Annulée" } as Record<string, string>)[status] ?? status;
}

/** Les actions proposées en un geste selon l'étape de la demande. */
function nextActions(status: string, type: string): { status: Status; label: string; primary?: boolean }[] {
  if (status === "pending") return [{ status: "confirmed", label: type === "booking" ? "Confirmer" : "Accepter", primary: true }, { status: "rejected", label: "Refuser" }];
  if (status === "confirmed") {
    if (type === "order") return [{ status: "in_progress", label: "En préparation", primary: true }, { status: "completed", label: "Prête / livrée" }];
    if (type === "quote") return [{ status: "in_progress", label: "Préparer le devis", primary: true }, { status: "completed", label: "Devis envoyé" }];
    return [{ status: "completed", label: "Marquer terminée", primary: true }, { status: "cancelled", label: "Annuler" }];
  }
  if (status === "in_progress") return [{ status: "completed", label: type === "order" ? "Prête / livrée" : type === "quote" ? "Devis envoyé" : "Marquer terminée", primary: true }];
  return [{ status: "pending", label: "Rouvrir" }];
}



function whatsappMessage(name: string, org: string, type: string, status: string, trade: Trade) {
  const what = typeLabel(type, trade).toLowerCase();
  const hello = greeting(name, org);
  if (status === "pending") return `${hello} Nous avons bien reçu votre ${what}.`;
  if (status === "confirmed") return `${hello} Votre ${what} est confirmée. À bientôt !`;
  if (status === "in_progress") return type === "order" ? `${hello} Votre commande est en préparation.` : `${hello} Nous travaillons sur votre ${what}.`;
  if (status === "completed") return type === "order" ? `${hello} Votre commande est prête.` : `${hello} Merci pour votre confiance !`;
  if (status === "rejected") return `${hello} Nous sommes désolés, nous ne pouvons pas donner suite à votre ${what} pour le moment.`;
  return hello;
}



export default async function WorkspaceRequestsPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("organization_members")
    .select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership?.organization_id) notFound();

  const { data: organization } = await supabase.from("organizations")
    .select("name,workspace_config").eq("id", membership.organization_id).maybeSingle();
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[]; original_client_choices?: { activity_sector?: string } };
  const modules = Array.isArray(config.modules) ? config.modules : [];
  const canSeeRequests = !config.version || modules.some((module) => ["orders", "bookings", "quote_requests"].includes(module));
  if (!canSeeRequests) notFound();
  const orgName = String(organization?.name ?? "");
  const normalize = (v: string) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const trade = detectTrade(normalize(`${config.original_client_choices?.activity_sector ?? ""} ${orgName}`), modules);

  const { data: requests, error } = await supabase.from("workspace_requests")
    .select("id,card_id,request_type,customer_name,customer_email,customer_phone,message,requested_at,items,total,currency,status,created_at")
    .eq("organization_id", membership.organization_id)
    .order("created_at", { ascending: false }).limit(100);

  const all = requests ?? [];
  const count = (fn: (s: string) => boolean) => all.filter((r) => fn(String(r.status))).length;
  const pendingCount = count((s) => s === "pending");
  const orderCount = all.filter((r) => r.request_type === "order").length;
  const bookingCount = all.filter((r) => r.request_type === "booking").length;
  const quoteCount = all.filter((r) => r.request_type === "quote").length;
  const pendingTotal = all.filter((r) => r.status === "pending" && r.request_type === "order").reduce((sum, r) => sum + (Number(r.total) || 0), 0);

  const { vue } = await searchParams;
  const view = pickRequestView(vue, all.map((r) => String(r.status)));
  const list = all.filter((r) => view.match(String(r.status)));

  const onlyOrders = orderCount > 0 && quoteCount === 0 && bookingCount === 0;
  const title = onlyOrders ? "Commandes" : trade === "hospitality" ? "Réservations" : trade === "artisan" ? "Demandes & devis" : "Demandes reçues";

  const kpis = [
    { label: "À traiter", value: pendingCount, note: pendingCount ? "en attente de réponse" : "tout est à jour", chip: pendingCount ? "Nouveau" : undefined },
    ...(orderCount || modules.includes("orders") ? [{ label: "Commandes", value: orderCount, note: pendingTotal ? `${formatDH(pendingTotal)} en attente` : "reçues" }] : []),
    ...(bookingCount || modules.includes("bookings") ? [{ label: trade === "beauty" ? "Rendez-vous" : trade === "realestate" ? "Visites" : "Réservations", value: bookingCount, note: "reçues" }] : []),
    ...(quoteCount || modules.includes("quote_requests") ? [{ label: "Devis", value: quoteCount, note: "demandés" }] : []),
  ];

  return <div className="tc-client-ui flex flex-col gap-5">
    <ClientPageHeader title={title} sub="Tout ce que vos clients envoient depuis votre carte NFC. Répondez en un geste, puis prévenez-les sur WhatsApp." />
    <ClientKpis items={kpis} />
    {error && <p className="rounded-[20px] bg-[#FFF1E0] p-4 text-sm text-[#8A4B00]">Impossible de charger les demandes. Vérifiez les droits de votre organisation.</p>}

    <RequestFilters basePath="/dashboard/requests" statuses={all.map((r) => String(r.status))} active={view.key} />

    <section>
    <PaginatedList key={view.key} label="demandes" className="grid gap-3.5 lg:grid-cols-2">
      {list.map((request) => {
        const type = String(request.request_type);
        const status = String(request.status);
        const items = Array.isArray(request.items) ? request.items as RequestItem[] : [];
        const isStay = type === "booking" && (trade === "hospitality" || /^Chambre :/m.test(String(request.message ?? "")));
        return <RequestCard key={request.id} id={request.id} kind={typeLabel(type, trade)} name={String(request.customer_name ?? "")} createdAt={request.created_at}
          status={status} statusLabel={(s) => statusLabel(s, type)} statuses={STATUSES} actions={nextActions(status, type)} formAction={updateWorkspaceRequestStatus}
          highlight={request.requested_at ? { label: isStay ? "Arrivée" : type === "quote" ? "Souhaité le" : "Le", value: isStay ? dayLabel(request.requested_at) : dateTimeLabel(request.requested_at) } : null}
          message={request.message} phone={request.customer_phone} email={request.customer_email}
          whatsapp={whatsappLink(request.customer_phone, whatsappMessage(String(request.customer_name ?? ""), orgName, type, status, trade))}>
          {items.length > 0 && <div className="rounded-[18px] border border-[#ECEBE6] p-3.5">
            {items.map((item, i) => <div key={item.product_id ?? i} className="flex justify-between gap-3 py-1 text-sm"><span>{item.name} <span className="text-[#6F6B63]">× {item.quantity}</span></span><span className="font-semibold">{formatDH(item.line_total)}</span></div>)}
            {type === "order" && <div className="mt-2 flex justify-between border-t border-[#ECEBE6] pt-2 font-semibold"><span>Total</span><span>{formatDH(request.total)}</span></div>}
          </div>}
        </RequestCard>;
      })}
    </PaginatedList>
    </section>
    {!list.length && !error && (all.length
      ? <ClientEmpty title={view.key === "a-traiter" ? "Rien à traiter" : "Aucune demande ici"}>{view.key === "a-traiter" ? "Toutes les demandes ont reçu une réponse." : "Changez de filtre pour voir les autres demandes."}</ClientEmpty>
      : <ClientEmpty title="Aucune demande pour le moment">Les commandes, réservations et demandes de devis envoyées depuis votre carte NFC apparaîtront ici.</ClientEmpty>)}
  </div>;
}

