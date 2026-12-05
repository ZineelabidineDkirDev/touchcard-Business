import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateWorkspaceRequestStatus } from "@/app/actions/workspace-requests";
import { ClientEmpty, ClientKpis, ClientPageHeader, ClientPill, clientPanel } from "@/components/dashboard/client-ui";

const labels: Record<string, string> = { order: "Commande", booking: "Réservation", quote: "Demande de devis" };
const statusLabels: Record<string, string> = {
  pending: "En attente", confirmed: "Confirmée", in_progress: "En cours",
  completed: "Terminée", rejected: "Refusée", cancelled: "Annulée",
};

type RequestItem = { product_id: string; name: string; quantity: number; unit_price: number; line_total: number };

export default async function WorkspaceRequestsPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("organization_members")
    .select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership?.organization_id) notFound();

  const { data: organization } = await supabase.from("organizations")
    .select("name,workspace_config").eq("id", membership.organization_id).maybeSingle();
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[] };
  const modules = Array.isArray(config.modules) ? config.modules : [];
  const canSeeRequests = !config.version || modules.some((module) => ["orders", "bookings", "quote_requests"].includes(module));
  if (!canSeeRequests) notFound();

  const { data: requests, error } = await supabase.from("workspace_requests")
    .select("id,card_id,request_type,customer_name,customer_email,customer_phone,message,requested_at,items,total,currency,status,created_at")
    .eq("organization_id", membership.organization_id)
    .order("created_at", { ascending: false }).limit(100);

  const pendingCount = (requests ?? []).filter((request) => request.status === "pending").length;
  const orderCount = (requests ?? []).filter((request) => request.request_type === "order").length;
  const bookingCount = (requests ?? []).filter((request) => request.request_type === "booking").length;
  const quoteCount = (requests ?? []).filter((request) => request.request_type === "quote").length;

  const list = requests ?? [];
  const pendingTotal = list.filter((r) => r.status === "pending").reduce((sum, r) => sum + (r.request_type === "order" ? Number(r.total) || 0 : 0), 0);
  const title = orderCount > 0 && quoteCount === 0 && bookingCount === 0 ? "Commandes" : "Demandes clients";

  return <div className="tc-client-ui flex flex-col gap-5">
    <ClientPageHeader title={title} sub="Commandes, réservations et demandes de devis reçues depuis votre page publique." />
    <ClientKpis items={[
      { label: "À traiter", value: pendingCount, note: pendingCount ? "en attente de réponse" : "tout est à jour", chip: pendingCount ? "Nouveau" : undefined },
      { label: "Commandes", value: orderCount, note: pendingTotal ? `${pendingTotal.toLocaleString("fr-FR")} DH en attente` : "reçues" },
      { label: "Réservations", value: bookingCount, note: "reçues" },
      { label: "Devis", value: quoteCount, note: "reçus" },
    ]} />
    {error && <p className="rounded-[20px] bg-[#FFF1E0] p-4 text-sm text-[#8A4B00]">Impossible de charger les demandes. Vérifiez les droits de votre organisation.</p>}
    <section className="grid gap-3.5 lg:grid-cols-2">
      {list.map((request) => {
        const items = Array.isArray(request.items) ? request.items as RequestItem[] : [];
        const tone = request.status === "pending" ? "pending" : request.status === "in_progress" ? "progress" : ["completed", "confirmed"].includes(request.status) ? "done" : "muted";
        return <article key={request.id} className={`${clientPanel} flex flex-col gap-4`} style={request.status === "pending" ? { boxShadow: "inset 4px 0 0 #F2B45A" } : undefined}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{request.customer_name}</h2><span className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-[11px] font-bold">{labels[request.request_type] ?? request.request_type}</span></div>
              <p className="mt-1 text-[13px] text-[#6F6B63]">Reçue le {new Date(request.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", dateStyle: "medium", timeStyle: "short" })}</p>
            </div>
            <ClientPill tone={tone}>{statusLabels[request.status] ?? request.status}</ClientPill>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <a className="inline-flex h-9 items-center gap-2 rounded-full bg-[#F4F3EE] px-3.5 font-semibold hover:bg-[#ECEBE6]" href={"tel:" + request.customer_phone}>{request.customer_phone}</a>
            {request.customer_phone && <a className="inline-flex h-9 items-center rounded-full bg-[#F4F3EE] px-3.5 font-semibold hover:bg-[#ECEBE6]" target="_blank" rel="noopener noreferrer" href={"https://wa.me/" + String(request.customer_phone).replace(/\D/g, "").replace(/^0/, "212")}>WhatsApp</a>}
            {request.customer_email && <a className="inline-flex h-9 items-center rounded-full bg-[#F4F3EE] px-3.5 font-semibold hover:bg-[#ECEBE6]" href={"mailto:" + request.customer_email}>{request.customer_email}</a>}
          </div>
          {request.requested_at && <p className="text-sm"><span className="text-[#6F6B63]">Date souhaitée :</span> <strong className="font-semibold">{new Date(request.requested_at).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", dateStyle: "full", timeStyle: "short" })}</strong></p>}
          {request.message && <p className="whitespace-pre-line rounded-[18px] bg-[#FAFAF7] p-3.5 text-sm text-[#3D3A34]">{request.message}</p>}
          {items.length > 0 && <div className="rounded-[18px] border border-[#ECEBE6] p-3.5">
            {items.map((item, i) => <div key={item.product_id ?? i} className="flex justify-between gap-3 py-1 text-sm"><span>{item.name} <span className="text-[#6F6B63]">× {item.quantity}</span></span><span className="font-semibold">{Number(item.line_total).toLocaleString("fr-FR")} DH</span></div>)}
            {request.request_type === "order" && <div className="mt-2 flex justify-between border-t border-[#ECEBE6] pt-2 font-semibold"><span>Total</span><span>{Number(request.total).toLocaleString("fr-FR")} DH</span></div>}
          </div>}
          <form action={updateWorkspaceRequestStatus} className="mt-auto flex flex-wrap items-center gap-2 border-t border-[#ECEBE6] pt-4">
            <input type="hidden" name="id" value={request.id}/>
            <select name="status" defaultValue={request.status} aria-label="Statut" className="h-10 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-4 text-sm font-semibold">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            <button className="h-10 rounded-full bg-[#0A0703] px-4 text-sm font-semibold text-white transition hover:-translate-y-0.5">Mettre à jour</button>
          </form>
        </article>;
      })}
    </section>
    {!list.length && !error && <ClientEmpty title="Aucune demande pour le moment">Les commandes, réservations et demandes de devis apparaîtront ici.</ClientEmpty>}
  </div>;
}
