import { PaginatedList } from "@/components/dashboard/pagination";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { CARD_LABELS, formatDh } from "@/lib/admin/request-status";
import { getAdminSettings, waLink } from "@/lib/admin/settings";
import { renewSubscription, sendSubscriptionReminder } from "@/app/actions/subscriptions";
import { formatDay, GRACE_DAYS, REMINDER_LABELS, reminderMessage, STATE_LABELS, subscriptionState, type SubscriptionStateKey } from "@/lib/subscription";

type Sub = { organization_id: string; current_period_end: string | null; reminders: Record<string, string> | null };
type Org = { id: string; name: string; slug: string; owner_id: string; phone: string | null; workspace_config: { original_client_choices?: { card_type?: string } } | null };
type Prospect = { user_id: string | null; full_name: string; phone: string; card_type: string };
type Payment = { organization_id: string; amount: number; paid_at: string };

const CHIP: Record<SubscriptionStateKey, string> = {
  ok: "bg-[#E9F9EE] text-[#106B33]", soon: "bg-[#FFF1E0] text-[#8A4B00]", due: "bg-[#FFE4DC] text-[#9A2A12]",
  grace: "bg-[#0A0703] text-[#D7FF08]", expired: "bg-[#9A2A12] text-white",
};
const ORDER: SubscriptionStateKey[] = ["expired", "grace", "due", "soon", "ok"];
const FILTERS = [["todo", "À traiter"], ["all", "Tous"]] as const;

export default async function SubscriptionsPage({ searchParams }: { searchParams: Promise<{ sel?: string; filter?: string; error?: string; renewed?: string }> }) {
  await connection();
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const [{ data: subs, error }, { data: orgs }, { data: prospects }, { data: payments }, settings] = await Promise.all([
    supabase.from("subscriptions").select("organization_id,current_period_end,reminders").eq("plan_code", "espace"),
    supabase.from("organizations").select("id,name,slug,owner_id,phone,workspace_config"),
    supabase.from("prospect_requests").select("user_id,full_name,phone,card_type"),
    supabase.from("subscription_payments").select("organization_id,amount,paid_at").order("paid_at", { ascending: false }),
    getAdminSettings(supabase),
  ]);
  const now = new Date();
  const price = formatDh(settings.renewalPrice);
  const orgById = new Map(((orgs ?? []) as Org[]).map((o) => [o.id, o]));
  const prospectByUser = new Map(((prospects ?? []) as Prospect[]).filter((p) => p.user_id).map((p) => [p.user_id!, p]));
  const paymentRows = (payments ?? []) as Payment[];

  const rows = ((subs ?? []) as Sub[]).flatMap((s) => {
    const org = orgById.get(s.organization_id);
    if (!org || !s.current_period_end) return [];
    const prospect = prospectByUser.get(org.owner_id);
    const state = subscriptionState(s.current_period_end, s.reminders, now);
    const contact = prospect?.full_name || org.name;
    const phone = prospect?.phone || org.phone || "";
    const first = contact.split(/\s+/)[0] || contact;
    const cardType = prospect?.card_type || org.workspace_config?.original_client_choices?.card_type || "";
    const last = paymentRows.find((p) => p.organization_id === org.id);
    const message = state.reminder ? reminderMessage(state.reminder, { first, name: org.name, price, end: state.periodEnd, graceEnd: state.graceEnd }) : "";
    return [{ org, contact, phone, card: CARD_LABELS[cardType] ?? cardType, state, message, last }];
  }).sort((a, b) => ORDER.indexOf(a.state.key) - ORDER.indexOf(b.state.key) || a.state.periodEnd.getTime() - b.state.periodEnd.getTime());

  const filter = query.filter === "all" ? "all" : "todo";
  const visible = filter === "all" ? rows : rows.filter((r) => r.state.key !== "ok" || r.state.reminder);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const kpis = [
    { label: "Rappels à envoyer", value: rows.filter((r) => r.state.reminder).length, note: "J-30, J-7, échéance, grâce", cls: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]" },
    { label: "Échéances < 30 j", value: rows.filter((r) => ["soon", "due"].includes(r.state.key)).length, note: `${price} / an chacune`, cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
    { label: "En grâce / suspendus", value: `${rows.filter((r) => r.state.key === "grace").length} / ${rows.filter((r) => r.state.key === "expired").length}`, note: `${GRACE_DAYS} jours de grâce`, cls: "bg-[#0A0703] border-[#0A0703] text-white" },
    { label: "Renouvelé cette année", value: formatDh(paymentRows.filter((p) => new Date(p.paid_at) >= yearStart).reduce((t, p) => t + Number(p.amount), 0)), note: `${rows.length} espace${rows.length > 1 ? "s" : ""} sous abonnement`, cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
  ];
  const notice = error
    ? "Impossible de charger les abonnements : collez d'abord la migration « annual_subscription » dans Supabase."
    : query.error === "renew" ? "Le renouvellement n'a pas pu être enregistré." : query.error === "remind" ? "Le rappel n'a pas pu être enregistré." : query.error ? "Demande invalide." : "";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Abonnements</h1>
        <p className="mt-1.5 text-base text-[#5E5A52]">Espaces E-Business et Personnalisée : 1re année incluse, puis {price} par an. Après {GRACE_DAYS} jours de grâce, commandes et réservations en ligne sont coupées.</p>
      </div>
      {notice && <p role="alert" className="rounded-2xl border-[1.5px] border-[#F3C3B8] bg-[#FFF1EE] px-4 py-3 text-sm text-[#9A2A12]">{notice}</p>}
      {query.renewed && <p role="status" className="rounded-2xl border-[1.5px] border-[#BFE8CB] bg-[#E9F9EE] px-4 py-3 text-sm text-[#106B33]">Renouvellement enregistré : l’espace est prolongé d’un an.</p>}

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={`rounded-[24px] border p-4 sm:p-5 ${k.cls}`}>
            <div className="text-[13px] font-semibold opacity-75">{k.label}</div>
            <div className="mt-2 text-[clamp(22px,2.4vw,30px)] font-semibold tracking-[-0.03em]">{k.value}</div>
            <div className="mt-1 text-xs opacity-70">{k.note}</div>
          </div>
        ))}
      </div>

      <nav aria-label="Filtre" className="flex gap-1.5">
        {FILTERS.map(([key, label]) => (
          <a key={key} href={`/dashboard/subscriptions?filter=${key}`} aria-current={filter === key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${filter === key ? "bg-[#0A0703] text-white" : "bg-white text-[#0A0703] ring-1 ring-[#E2E0D8]"}`}>{label}</a>
        ))}
      </nav>

      {visible.length === 0 && <p className="rounded-[24px] border border-[#ECEBE6] bg-white p-6 text-sm text-[#6F6B63]">{rows.length ? "Rien à traiter : toutes les échéances sont à plus de 30 jours." : "Aucun espace sous abonnement pour l’instant."}</p>}

      <PaginatedList label="espaces" focusIndex={visible.findIndex((v) => v.org.id === query.sel)} className="grid grid-cols-[minmax(0,1fr)] gap-3.5 lg:grid-cols-2">
        {visible.map(({ org, contact, phone, card, state, message, last }) => (
          <div key={org.id} id={org.id} className={`flex min-w-0 flex-col gap-3.5 rounded-[24px] border bg-white p-4 sm:p-5 ${query.sel === org.id ? "border-[#0A0703]" : "border-[#ECEBE6]"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-[17px] font-semibold">{org.name}</div>
                <div className="truncate text-[13px] text-[#6F6B63]">{contact}{phone ? ` · ${phone}` : ""}{card ? ` · ${card}` : ""}</div>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${CHIP[state.key]}`}>{STATE_LABELS[state.key]}</span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl bg-[#F4F3EE] px-3 py-2"><dt className="text-xs text-[#6F6B63]">Échéance</dt><dd className="font-semibold">{formatDay(state.periodEnd)}</dd></div>
              <div className="rounded-2xl bg-[#F4F3EE] px-3 py-2">
                <dt className="text-xs text-[#6F6B63]">{state.daysLeft >= 0 ? "Reste" : "Suspension"}</dt>
                <dd className="font-semibold">{state.daysLeft >= 0 ? `${state.daysLeft} jour${state.daysLeft > 1 ? "s" : ""}` : state.key === "expired" ? "en cours" : `le ${formatDay(state.graceEnd)}`}</dd>
              </div>
            </dl>
            {last && <p className="text-xs text-[#6F6B63]">Dernier renouvellement : {formatDh(Number(last.amount))} le {formatDay(new Date(last.paid_at))}</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              {state.reminder && phone ? (
                <form action={sendSubscriptionReminder}>
                  <input type="hidden" name="organization_id" value={org.id} />
                  <input type="hidden" name="step" value={state.reminder} />
                  <input type="hidden" name="link" value={waLink(phone, message)} />
                  <button className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#25D366] px-5 text-sm font-semibold text-white">{REMINDER_LABELS[state.reminder]} · WhatsApp</button>
                </form>
              ) : <span className="inline-flex h-12 items-center justify-center rounded-full bg-[#F4F3EE] px-5 text-sm text-[#6F6B63]">{state.reminder ? "Pas de téléphone" : "Aucun rappel à faire"}</span>}
              <form action={renewSubscription} className="flex h-12 items-center gap-1 rounded-full bg-[#0A0703] p-1 pl-4 text-white">
                <input type="hidden" name="organization_id" value={org.id} />
                <label className="flex min-w-0 flex-1 items-center gap-1 text-sm">
                  <input name="amount" type="number" min={0} step={1} defaultValue={settings.renewalPrice} aria-label="Montant encaissé" className="w-16 min-w-0 bg-transparent font-semibold outline-none" />DH
                </label>
                <button className="h-10 rounded-full bg-[#D7FF08] px-4 text-sm font-semibold text-[#0A0703]">Renouvelé +1 an</button>
              </form>
            </div>
          </div>
        ))}
      </PaginatedList>
    </div>
  );
}
