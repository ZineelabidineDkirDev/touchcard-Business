import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { adminStatusKey, CARD_LABELS, cardQuantity, formatDh, orderAmount } from "@/lib/admin/request-status";
import { delayLabel, fillTemplate, getAdminSettings } from "@/lib/admin/settings";
import { durationLabel, relativeDate } from "@/lib/admin/card-look";
import { AdminPayments, type PaymentRow } from "@/components/dashboard/admin-payments";
import { currentSiteUrl } from "@/lib/site-url";
import { LEGAL } from "@/lib/legal";

type Prospect = {
  id: string; user_id: string | null; full_name: string; phone: string; email: string; card_type: string; status: string; created_at: string;
  payment_status?: string | null; payment_requested_at?: string | null; paid_at?: string | null; client_access_enabled?: boolean | null; quantity?: number | null;
};

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ sel?: string; filter?: string; payment_error?: string }> }) {
  await connection();
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const [{ data, error }, { data: organizations }, settings] = await Promise.all([
    supabase.from("prospect_requests").select("*").order("created_at", { ascending: false }),
    supabase.from("organizations").select("owner_id"),
    getAdminSettings(supabase),
  ]);
  const owners = new Set((organizations ?? []).map((o) => o.owner_id));
  const now = new Date();
  const remindMs = settings.remindAfterHours * 3600_000;
  const origin = await currentSiteUrl();

  const prospects = ((data ?? []) as Prospect[]).filter((p) => !["no", "fix"].includes(adminStatusKey(p)));
  const rows: PaymentRow[] = prospects.map((p) => {
    const key = adminStatusKey(p);
    const ref = `TC-${p.id.slice(0, 8).toUpperCase()}`;
    const qty = cardQuantity(p);
    const amount = orderAmount(settings.prices[p.card_type], qty, settings.extraCardPrice);
    const price = amount ? formatDh(amount) : "—";
    const card = (CARD_LABELS[p.card_type] ?? p.card_type) + (qty > 1 ? ` × ${qty}` : "");
    const first = p.full_name.split(/\s+/)[0] || p.full_name;
    const requestedAt = p.payment_requested_at ?? null;
    const late = key === "pay" && remindMs > 0 && requestedAt != null && now.getTime() - new Date(requestedAt).getTime() > remindMs;
    const state: PaymentRow["state"] = key === "new" ? "new" : key === "pay" ? (late ? "late" : "pending") : "paid";
    const paidAt = p.paid_at ?? null;
    return {
      id: p.id, ref, name: p.full_name, phone: p.phone, cardType: p.card_type, card, price, amount, state,
      live: key === "live" || key === "setup", hasWorkspace: Boolean(p.user_id && owners.has(p.user_id)),
      sent: requestedAt ? relativeDate(requestedAt, now) : "—",
      history: [
        { label: "Demande reçue", done: true, when: relativeDate(p.created_at, now) },
        { label: "Lien de paiement envoyé", done: Boolean(requestedAt) || state === "paid", when: requestedAt ? relativeDate(requestedAt, now) : "—" },
        { label: "Relance", done: late, when: late ? "à faire" : "—" },
        { label: "Paiement confirmé", done: state === "paid", when: paidAt ? relativeDate(paidAt, now) : state === "paid" ? "reçu" : "—" },
      ],
      messages: {
        pay: fillTemplate(settings.messageTemplate, { first, ref, amount: price, link: `${origin}/login` }),
        remind: `Bonjour ${first}, petit rappel pour le règlement de votre carte ${card} (${ref}) : ${price}. Dès réception, nous créons votre espace.`,
        paid: `Bonjour ${first}, nous avons bien reçu votre paiement de ${price}. Votre espace TouchCard Business sera prêt sous ${delayLabel(settings.creationDelayHours)} et votre carte NFC sera livrée en ${LEGAL.deliveryDelay}. Merci !`,
      },
      paidAt, requestedAt,
    };
  });

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const paidThisMonth = rows.filter((r) => r.paidAt && new Date(r.paidAt) >= monthStart);
  const toCollect = rows.filter((r) => r.state !== "paid");
  const delays = rows.filter((r) => r.paidAt && r.requestedAt).map((r) => new Date(r.paidAt!).getTime() - new Date(r.requestedAt!).getTime()).filter((ms) => ms >= 0);
  const kpis = {
    cash: formatDh(paidThisMonth.reduce((t, r) => t + r.amount, 0)),
    cashCount: paidThisMonth.length,
    collect: formatDh(toCollect.reduce((t, r) => t + r.amount, 0)),
    collectCount: toCollect.length,
    late: rows.filter((r) => r.state === "late").length,
    remindNote: settings.remindAfterHours ? `sans réponse depuis ${settings.remindAfterHours} h` : "relance automatique désactivée",
    delay: durationLabel(delays.length ? delays.reduce((a, b) => a + b, 0) / delays.length : null),
  };

  const notice = error
    ? "Impossible de charger les paiements. Vérifiez que la migration prospect_requests est appliquée."
    : query.payment_error === "1" ? "Le statut de paiement n’a pas pu être enregistré. Vérifiez que la migration « prospect_payment_status » est appliquée sur Supabase." : "";

  return <AdminPayments rows={rows} kpis={kpis} initialSel={query.sel ?? ""} initialFilter={query.filter ?? "pending"} notice={notice} />;
}
