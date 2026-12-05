import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { clientDestination } from "@/lib/auth/client-flow";
import { AdminShell } from "@/components/dashboard/admin-shell";
import { adminStatusKey, CARD_PRICES, formatDh } from "@/lib/admin/request-status";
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
    return (
      <ClientDashboardShell
        clientDisplayName={clientDisplayName}
        email={user.email || ""}
        avatarUrl={String(user.user_metadata.avatar_url || "")}
        notificationsEnabled={preferences.notifications_enabled ?? true}
        enabledModules={enabledModules}
        hasWorkspaceConfig={hasWorkspaceConfig}
        hiddenModules={hiddenModules}
      >
        {children}
      </ClientDashboardShell>
    );
  }

  const [{ data: adminRequests }, { count: pendingDesigns }] = await Promise.all([
    supabase.from("prospect_requests").select("*"),
    supabase.from("card_design_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const requests = (adminRequests ?? []) as { status: string; payment_status?: string | null; paid_at?: string | null; card_type: string; client_access_enabled?: boolean | null }[];
  const paidThisMonth = requests.filter((r) => r.paid_at && new Date(r.paid_at) >= monthStart);
  const counts = {
    newRequests: requests.filter((r) => adminStatusKey(r) === "new").length,
    pendingPayments: requests.filter((r) => adminStatusKey(r) === "pay").length,
    pendingDesigns: pendingDesigns ?? 0,
    monthRevenue: formatDh(paidThisMonth.reduce((sum, r) => sum + (CARD_PRICES[r.card_type] ?? 0), 0)),
    monthPayments: paidThisMonth.length,
  };

  // Préférence « Alertes dans l'espace » : masque les compteurs du menu si elle est désactivée.
  if (preferences.notifications_enabled === false) { counts.newRequests = 0; counts.pendingPayments = 0; counts.pendingDesigns = 0; }
  return <AdminShell counts={counts} name={String(user.user_metadata.full_name || user.email || "")}>{children}</AdminShell>;
}

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <Suspense fallback={<DashboardLoading />}><AuthenticatedDashboard>{children}</AuthenticatedDashboard></Suspense>;
}
