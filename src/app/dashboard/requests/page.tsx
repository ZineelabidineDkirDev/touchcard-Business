import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateWorkspaceRequestStatus } from "@/app/actions/workspace-requests";
import { ClientEmpty, ClientKpis, ClientPageHeader, ClientPill, clientPanel } from "@/components/dashboard/client-ui";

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

const VIEWS = [
  { key: "a-traiter", label: "À traiter", match: (s: string) => s === "pending" },
  { key: "en-cours", label: "En cours", match: (s: string) => s === "confirmed" || s === "in_progress" },
  { key: "terminees", label: "Terminées", match: (s: string) => s === "completed" || s === "rejected" || s === "cancelled" },
  { key: "toutes", label: "Toutes", match: () => true },
] as const;

/** Numéro marocain → format international pour wa.me. */
function whatsappNumber(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "212" + digits.slice(1);
  if (digits.length === 9 && /^[5-7]/.test(digits)) digits = "212" + digits;
  return digits;
}

function whatsappMessage(name: string, org: string, type: string, status: string, trade: Trade) {
  const what = typeLabel(type, trade).toLowerCase();
  const hello = `Bonjour ${name.split(" ")[0] || ""}, ici ${org}.`.replace(" ,", ",");
  if (status === "pending") return `${hello} Nous avons bien reçu votre ${what}.`;
  if (status === "confirmed") return `${hello} Votre ${what} est confirmée. À bientôt !`;
  if (status === "in_progress") return type === "order" ? `${hello} Votre commande est en préparation.` : `${hello} Nous travaillons sur votre ${what}.`;
  if (status === "completed") return type === "order" ? `${hello} Votre commande est prête.` : `${hello} Merci pour votre confiance !`;
  if (status === "rejected") return `${hello} Nous sommes désolés, nous ne pouvons pas donner suite à votre ${what} pour le moment.`;
  return hello;
}

function formatDH(value: unknown) {
  return `${Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 }).replace(/[  ]/g, " ")} DH`;
}

function receivedLabel(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 24 * 60) return `il y a ${Math.round(minutes / 60)} h`;
  return "le " + new Date(iso).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", dateStyle: "medium", timeStyle: "short" });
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
  const view = VIEWS.find((v) => v.key === vue) ?? (pendingCount ? VIEWS[0] : VIEWS[3]);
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

    <nav aria-label="Filtrer les demandes" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {VIEWS.map((v) => {
        const active = v.key === view.key;
        const n = count(v.match);
        return <Link key={v.key} href={`/dashboard/requests?vue=${v.key}`} scroll={false} aria-current={active ? "page" : undefined} className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${active ? "bg-[#0A0703] text-white" : "border-[1.5px] border-[#E2E0D8] bg-white text-[#0A0703] hover:border-[#0A0703]"}`}>
          {v.label}<span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${active ? "bg-[#D7FF08] text-[#0A0703]" : "bg-[#F4F3EE] text-[#6F6B63]"}`}>{n}</span>
        </Link>;
      })}
    </nav>

    <section className="grid gap-3.5 lg:grid-cols-2">
      {list.map((request) => {
        const type = String(request.request_type);
        const status = String(request.status);
        const items = Array.isArray(request.items) ? request.items as RequestItem[] : [];
        const tone = status === "pending" ? "pending" : status === "in_progress" ? "progress" : ["completed", "confirmed"].includes(status) ? "done" : "muted";
        const isStay = type === "booking" && (trade === "hospitality" || /^Chambre :/m.test(String(request.message ?? "")));
        const phone = String(request.customer_phone ?? "");
        const wa = phone ? `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(whatsappMessage(String(request.customer_name ?? ""), orgName, type, status, trade))}` : "";
        return <article key={request.id} className={`${clientPanel} flex flex-col gap-4`} style={status === "pending" ? { boxShadow: "inset 4px 0 0 #D7FF08" } : undefined}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-wider text-[#6F6B63]">{typeLabel(type, trade)}</p>
              <h2 className="mt-0.5 truncate text-lg font-semibold">{request.customer_name}</h2>
              <p className="mt-0.5 text-[13px] text-[#6F6B63]">Reçue {receivedLabel(request.created_at)}</p>
            </div>
            <ClientPill tone={tone}>{statusLabel(status, type)}</ClientPill>
          </div>

          {request.requested_at && <div className="flex items-center gap-3 rounded-[18px] bg-[#0A0703] px-4 py-3 text-white">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#D7FF08]">{isStay ? "Arrivée" : type === "quote" ? "Souhaité le" : "Le"}</span>
            <strong className="text-sm font-semibold first-letter:uppercase">{new Date(request.requested_at).toLocaleString("fr-FR", isStay ? { timeZone: "Africa/Casablanca", dateStyle: "full" } : { timeZone: "Africa/Casablanca", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</strong>
          </div>}
          {request.message && <p className="whitespace-pre-line rounded-[18px] bg-[#FAFAF7] p-3.5 text-sm text-[#3D3A34]">{request.message}</p>}
          {items.length > 0 && <div className="rounded-[18px] border border-[#ECEBE6] p-3.5">
            {items.map((item, i) => <div key={item.product_id ?? i} className="flex justify-between gap-3 py-1 text-sm"><span>{item.name} <span className="text-[#6F6B63]">× {item.quantity}</span></span><span className="font-semibold">{formatDH(item.line_total)}</span></div>)}
            {type === "order" && <div className="mt-2 flex justify-between border-t border-[#ECEBE6] pt-2 font-semibold"><span>Total</span><span>{formatDH(request.total)}</span></div>}
          </div>}

          <div className="flex flex-wrap gap-2 text-sm">
            {wa && <a className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 font-semibold text-white" target="_blank" rel="noopener noreferrer" href={wa}><WhatsAppIcon/>Répondre</a>}
            {phone && <a className="inline-flex h-10 items-center rounded-full bg-[#F4F3EE] px-4 font-semibold hover:bg-[#ECEBE6]" href={"tel:" + phone}>Appeler · {phone}</a>}
            {request.customer_email && <a className="inline-flex h-10 min-w-0 max-w-full items-center rounded-full bg-[#F4F3EE] px-4 font-semibold hover:bg-[#ECEBE6]" href={"mailto:" + request.customer_email}><span className="truncate">{request.customer_email}</span></a>}
          </div>

          <div className="mt-auto border-t border-[#ECEBE6] pt-4">
            <div className="flex flex-wrap gap-2">
              {nextActions(status, type).map((a) => <form key={a.status} action={updateWorkspaceRequestStatus}>
                <input type="hidden" name="id" value={request.id}/><input type="hidden" name="status" value={a.status}/>
                <button className={`h-10 rounded-full px-4 text-sm font-bold transition hover:-translate-y-0.5 ${a.primary ? "bg-[#0A0703] text-[#D7FF08]" : a.status === "rejected" || a.status === "cancelled" ? "border-[1.5px] border-[#F3C9C4] bg-white text-[#B42318]" : "border-[1.5px] border-[#E2E0D8] bg-white text-[#0A0703]"}`}>{a.label}</button>
              </form>)}
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-xs font-semibold text-[#6F6B63]">Choisir un autre statut</summary>
              <form action={updateWorkspaceRequestStatus} className="mt-2 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={request.id}/>
                <select name="status" defaultValue={status} aria-label="Statut" className="h-10 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-4 text-sm font-semibold">{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s, type)}</option>)}</select>
                <button className="h-10 rounded-full border-[1.5px] border-[#0A0703] bg-white px-4 text-sm font-semibold">Enregistrer</button>
              </form>
            </details>
          </div>
        </article>;
      })}
    </section>
    {!list.length && !error && (all.length
      ? <ClientEmpty title={view.key === "a-traiter" ? "Rien à traiter" : "Aucune demande ici"}>{view.key === "a-traiter" ? "Toutes les demandes ont reçu une réponse." : "Changez de filtre pour voir les autres demandes."}</ClientEmpty>
      : <ClientEmpty title="Aucune demande pour le moment">Les commandes, réservations et demandes de devis envoyées depuis votre carte NFC apparaîtront ici.</ClientEmpty>)}
  </div>;
}

function WhatsAppIcon() {
  return <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.13c-.25.69-1.44 1.32-1.98 1.37-.51.05-.98.24-3.3-.69-2.79-1.1-4.55-3.95-4.69-4.13-.13-.18-1.12-1.49-1.12-2.85s.71-2.02.97-2.3c.25-.28.55-.35.73-.35l.53.01c.17.01.4-.06.62.48.25.6.84 2.06.92 2.21.07.15.12.32.02.51-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.3-.13.6.17.29.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.29.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.29.39-.24.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.57.34.07.12.07.71-.18 1.4Z"/></svg>;
}
