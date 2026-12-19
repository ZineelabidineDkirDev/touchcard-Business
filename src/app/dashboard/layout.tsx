import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { clientDestination } from "@/lib/auth/client-flow";
import { AdminShell } from "@/components/dashboard/admin-shell";
import { adminStatusKey, cardQuantity, formatDh, orderAmount } from "@/lib/admin/request-status";
import { getAdminSettings } from "@/lib/admin/settings";
import { DEFAULT_RENEWAL_PRICE, subscriptionState } from "@/lib/subscription";
import { SubscriptionBanner } from "@/components/dashboard/subscription-banner";
import { ClientDashboardShell } from "@/components/dashboard/client-dashboard-shell";

function DashboardLoading() {
  return (
    <div className="min-h-screen bg-slate-50 p-8"><div className="mx-auto max-w-7xl animate-pulse"><div className="h-8 w-56 rounded bg-slate-200" /><div className="mt-6 h-4 w-80 rounded bg-slate-200" /><div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-32 rounded-2xl bg-white" />)}</div></div></div>
  );
}

async function AuthenticatedDashboard({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const isSuperAdmin = isPlatformSuperAdmin(user.email);
  if (!isSuperAdmin) {
    const { data: clientRequest } = await supabase.from("prospect_requests").select("status, password_initialized, client_access_enabled").eq("user_id", user.id).maybeSingle();
    const destination = clientDestination(clientRequest);
    if (destination !== "/dashboard") redirect(destination);
  }
  const { data: membership } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
  let enabledModules: string[] = [];
  let hasWorkspaceConfig = false;
  let clientDisplayName = String(user.user_metadata.full_name || user.user_metadata.name || "");
  if (membership?.organization_id) {
    const { data: organization } = await supabase.from("organizations").select("name, workspace_config").eq("id", membership.organization_id).maybeSingle();
    const config = organization?.workspace_config as { version?: number; modules?: string[] } | null;
    hasWorkspaceConfig = Boolean(config?.version);
    if (organization?.name) clientDisplayName = organization.name;
    enabledModules = Array.isArray(config?.modules) ? config.modules : [];
  }
  const preferences = (user.user_metadata?.dashboard_preferences ?? {}) as { hidden_modules?: string[]; notifications_enabled?: boolean };
  const hiddenModules = Array.isArray(preferences.hidden_modules) ? preferences.hidden_modules : [];

  if (!isSuperAdmin) {
    const orgId = membership?.organization_id;
    const pending = (table: string, extra?: [string, string]) => {
      if (!orgId) return Promise.resolve({ count: 0 });
      let q = supabase.from(table).select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("status", "pending");
      if (extra) q = q.eq(extra[0], extra[1]);
      return q.then((r: { count: number | null }) => ({ count: r.count ?? 0 }), () => ({ count: 0 }));
    };
    const has = (id: string) => enabledModules.includes(id);
    const zero = Promise.resolve({ count: 0 });
    const [orders, quotes, appointments, health, rental, gym, school, contacts, offerRow] = await Promise.all([
      has("orders") ? pending("workspace_requests", ["request_type", "order"]) : zero,
      has("quote_requests") ? pending("workspace_requests", ["request_type", "quote"]) : zero,
      has("bookings") ? pending("business_appointments") : zero,
      has("doctor_appointments") ? pending("healthcare_appointments") : zero,
      has("car_rental") ? pending("rental_bookings") : zero,
      has("gym_registration") ? pending("gym_registrations") : zero,
      has("school_registration") ? pending("school_enrollments") : zero,
      orgId ? supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organization_id", orgId).then((r: { count: number | null }) => ({ count: r.count ?? 0 }), () => ({ count: 0 })) : zero,
      supabase.from("prospect_requests").select("card_type").eq("user_id", user.id).maybeSingle(),
    ]);
    const { data: subscription } = orgId
      ? await supabase.from("subscriptions").select("current_period_end").eq("organization_id", orgId).eq("plan_code", "espace").maybeSingle()
        .then((r: { data: { current_period_end: string | null } | null }) => r, () => ({ data: null }))
      : { data: null };
    const subscriptionState_ = subscription?.current_period_end ? subscriptionState(subscription.current_period_end, null) : null;
    let subscriptionBanner: React.ReactNode = null;
    if (subscriptionState_ && subscriptionState_.key !== "ok") {
      const { data: renewal } = await supabase.rpc("touchcard_renewal_price").then((r: { data: unknown }) => r, () => ({ data: null }));
      const price = Number(renewal) > 0 ? Number(renewal) : DEFAULT_RENEWAL_PRICE;
      subscriptionBanner = <SubscriptionBanner state={subscriptionState_} price={formatDh(price)} name={clientDisplayName} />;
    }
    const badges = { orders: orders.count, quotes: quotes.count, appointments: appointments.count, health: health.count, rental: rental.count, gym: gym.count, school: school.count, contacts: contacts.count };
    const showBadges = preferences.notifications_enabled ?? true;
    return (
      <ClientDashboardShell
        clientDisplayName={clientDisplayName}
        fullName={String(user.user_metadata.full_name || user.user_metadata.name || clientDisplayName || "")}
        email={user.email || ""}
        notificationsEnabled={showBadges}
        enabledModules={enabledModules}
        hasWorkspaceConfig={hasWorkspaceConfig}
        hiddenModules={hiddenModules}
        badges={showBadges ? badges : {}}
        banner={subscriptionBanner}
        offer={String((offerRow as { data?: { card_type?: string } | null }).data?.card_type ?? "")}
      >
        {children}
      </ClientDashboardShell>
    );
  }

  const [{ data: adminRequests }, { count: pendingDesigns }, settings, { data: subscriptions }] = await Promise.all([
    supabase.from("prospect_requests").select("*"),
    supabase.from("card_design_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    getAdminSettings(supabase),
    supabase.from("subscriptions").select("current_period_end,reminders").eq("plan_code", "espace"),
  ]);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const requests = (adminRequests ?? []) as { status: string; payment_status?: string | null; paid_at?: string | null; card_type: string; client_access_enabled?: boolean | null; quantity?: number | null }[];
  const paidThisMonth = requests.filter((r) => r.paid_at && new Date(r.paid_at) >= monthStart);
  const counts = {
    newRequests: requests.filter((r) => adminStatusKey(r) === "new").length,
    pendingPayments: requests.filter((r) => ["new", "pay"].includes(adminStatusKey(r))).length,
    pendingDesigns: pendingDesigns ?? 0,
    monthRevenue: formatDh(paidThisMonth.reduce((sum, r) => sum + orderAmount(settings.prices[r.card_type], cardQuantity(r), settings.extraCardPrice), 0)),
    monthPayments: paidThisMonth.length,
    subscriptionReminders: ((subscriptions ?? []) as { current_period_end: string | null; reminders: Record<string, string> | null }[])
      .filter((s) => s.current_period_end && subscriptionState(s.current_period_end, s.reminders).reminder).length,
  };

  return <AdminShell counts={counts} name={String(user.user_metadata.full_name || user.email || "")}>{children}</AdminShell>;
}

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <Suspense fallback={<DashboardLoading />}><AuthenticatedDashboard>{children}</AuthenticatedDashboard></Suspense>;
}
