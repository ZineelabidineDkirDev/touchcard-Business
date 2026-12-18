/** Chiffres d'une période pour un espace client : visites (NFC, QR, lien), interactions et demandes reçues. */
type SupabaseLike = { from: (table: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

export type PeriodStats = {
  visits: number; nfc: number; qr: number; direct: number; clicks: number; saves: number;
  orders: number; bookings: number; quotes: number;
  /** Chiffre d'affaires des commandes acceptées (confirmées, en cours ou terminées), en DH. */
  revenue: number;
  /** Demandes traitées (acceptées ou refusées) sur les demandes reçues. */
  handled: number; received: number;
};

const ACCEPTED = ["confirmed", "in_progress", "completed"];

async function countEvents(supabase: SupabaseLike, orgId: string, type: string, from: Date, to: Date) {
  try {
    const { count } = await supabase.from("card_events").select("id", { count: "exact", head: true })
      .eq("organization_id", orgId).eq("event_type", type).gte("created_at", from.toISOString()).lt("created_at", to.toISOString());
    return count ?? 0;
  } catch { return 0; }
}

export async function periodStats(supabase: SupabaseLike, orgId: string, from: Date, to: Date): Promise<PeriodStats> {
  const [view, nfc, qr, clicks, saves, requests] = await Promise.all([
    countEvents(supabase, orgId, "view", from, to),
    countEvents(supabase, orgId, "nfc_scan", from, to),
    countEvents(supabase, orgId, "qr_scan", from, to),
    countEvents(supabase, orgId, "click", from, to),
    countEvents(supabase, orgId, "contact_save", from, to),
    Promise.resolve(supabase.from("workspace_requests").select("request_type,status,total")
      .eq("organization_id", orgId).gte("created_at", from.toISOString()).lt("created_at", to.toISOString()).limit(5000))
      .then((r: { data: { request_type: string; status: string; total: number | null }[] | null }) => r.data ?? [], () => []),
  ]);
  const of = (type: string) => requests.filter((r) => r.request_type === type);
  return {
    // Une visite par NFC ou QR est enregistrée comme scan (pas comme « view ») : on additionne.
    visits: view + nfc + qr, nfc, qr, direct: view, clicks, saves,
    orders: of("order").length, bookings: of("booking").length, quotes: of("quote").length,
    revenue: of("order").filter((r) => ACCEPTED.includes(r.status)).reduce((t, r) => t + Number(r.total ?? 0), 0),
    handled: requests.filter((r) => r.status !== "pending").length, received: requests.length,
  };
}
