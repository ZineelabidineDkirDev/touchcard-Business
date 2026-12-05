import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveDashboardSettings } from "@/app/actions/dashboard-settings";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { AdminTitle, Notice, Panel, adminBtnInk } from "@/components/dashboard/admin-ui";
import { AdminPreferences } from "@/components/dashboard/admin-preferences";
import { getAdminSettings } from "@/lib/admin/settings";

// Chaque rubrique du menu est liée aux modules activés à la création de l'espace client (formule demandée).
const modules = [
  { id: "digital_card", title: "Cartes digitales", description: "Accès à la gestion de vos cartes NFC et QR.", workspace: ["digital_card"] },
  { id: "requests", title: "Demandes clients", description: "Commandes, réservations et demandes de devis.", workspace: ["orders", "bookings", "quote_requests"] },
  { id: "crm_contacts", title: "Contacts & prospects", description: "Votre carnet de contacts et vos prospects.", workspace: ["crm_contacts"] },
  { id: "analytics", title: "Statistiques", description: "Consultation des vues, scans et interactions.", workspace: ["analytics"] },
];

function Toggle({ name, title, text, checked, disabled, hiddenField }: { name: string; title: string; text: string; checked: boolean; disabled?: boolean; hiddenField?: string }) {
  return (
    <label className={`flex items-center justify-between gap-4 py-4 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
      <span className="min-w-0"><span className="block text-[15px] font-semibold">{title}</span><span className="mt-0.5 block text-[13px] text-[#6F6B63]">{text}</span></span>
      {hiddenField && <input type="hidden" name="rendered_module" value={hiddenField} />}
      <input type="checkbox" name={name} defaultChecked={checked} disabled={disabled} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-[#E3E1DA] transition peer-checked:bg-[#0A0703] peer-focus-visible:ring-4 peer-focus-visible:ring-[#D7FF08]/70 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-[#D7FF08] rtl:after:left-auto rtl:after:right-1 rtl:peer-checked:after:-translate-x-5" />
    </label>
  );
}

export default async function DashboardSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const query = await searchParams;
  const isAdmin = isPlatformSuperAdmin(user.email);
  if (isAdmin) {
    const settings = await getAdminSettings(supabase);
    const notice = query.saved === "1" ? { tone: "ok" as const, text: "✓ Préférences enregistrées." }
      : query.error === "migration" || !settings.stored ? { tone: "error" as const, text: "Les réglages ne peuvent pas encore être enregistrés : appliquez la migration « platform_settings » sur Supabase. Les valeurs par défaut sont utilisées en attendant." }
      : query.error ? { tone: "error" as const, text: "L’enregistrement a échoué. Veuillez réessayer." } : null;
    const lastSignIn = user.last_sign_in_at
      ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(new Date(user.last_sign_in_at))
      : "—";
    return <AdminPreferences settings={settings} email={user.email ?? ""} name={String(user.user_metadata?.full_name || "")} lastSignIn={lastSignIn} notice={notice} />;
  }
  const preferences = (user.user_metadata?.dashboard_preferences ?? {}) as {
    hidden_modules?: string[]; notifications_enabled?: boolean; email_notifications?: boolean; browser_notifications?: boolean;
  };
  const hidden = Array.isArray(preferences.hidden_modules) ? preferences.hidden_modules : [];
  let enabledModules: string[] = [];
  let hasWorkspaceConfig = false;
  if (!isAdmin) {
    const { data: membership } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
    if (membership?.organization_id) {
      const { data: organization } = await supabase.from("organizations").select("workspace_config").eq("id", membership.organization_id).maybeSingle();
      const config = organization?.workspace_config as { version?: number; modules?: string[] } | null;
      hasWorkspaceConfig = Boolean(config?.version);
      enabledModules = Array.isArray(config?.modules) ? config.modules : [];
    }
  }

  return (
    <div className="flex max-w-[880px] flex-col gap-5">
      <AdminTitle title="Préférences" text={isAdmin ? "Vos réglages personnels d’administrateur." : "Adaptez votre tableau de bord à votre manière de travailler."} />
      {query.saved === "1" && <Notice tone="ok">✓ Vos préférences ont été enregistrées.</Notice>}
      {query.error && <Notice tone="error">L’enregistrement a échoué. Veuillez réessayer.</Notice>}

      <form action={saveDashboardSettings} className="flex flex-col gap-5">
        {!isAdmin && (
          <Panel title="Rubriques du menu" text="Affichez ou masquez des rubriques. Cela ne modifie ni votre formule ni vos données.">
            <div className="-my-4 divide-y divide-[#ECEBE6]">
              {modules.map((m) => {
                const included = !hasWorkspaceConfig || m.workspace.some((id) => enabledModules.includes(id));
                return <Toggle key={m.id} name={m.id} title={m.title} text={included ? m.description : "Non inclus dans votre formule actuelle."} checked={included && !hidden.includes(m.id)} disabled={!included} hiddenField={included ? m.id : undefined} />;
              })}
            </div>
          </Panel>
        )}
        <Panel title="Notifications" text={isAdmin ? "Comment être prévenu des nouvelles demandes et des paiements." : "Choisissez comment être prévenu de votre activité."}>
          <div className="-my-4 divide-y divide-[#ECEBE6]">
            <Toggle name="notifications_enabled" title="Alertes dans l’espace" text={isAdmin ? "Compteurs des nouvelles demandes et paiements dans le menu." : "Afficher les alertes dans la barre supérieure."} checked={preferences.notifications_enabled ?? true} />
            <Toggle name="email_notifications" title="Notifications par e-mail" text="Préférence enregistrée ; l’envoi sera activé avec le service de notifications." checked={preferences.email_notifications ?? false} />
            <Toggle name="browser_notifications" title="Notifications du navigateur" text="Préférence enregistrée pour les futures alertes du navigateur." checked={preferences.browser_notifications ?? false} />
          </div>
        </Panel>
        <Panel title="Compte">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt className="text-[#6F6B63]">E-mail</dt><dd className="font-medium [overflow-wrap:anywhere]">{user.email}</dd>
            <dt className="text-[#6F6B63]">Rôle</dt><dd className="font-medium">{isAdmin ? "Super admin TouchCard" : "Client TouchCard Business"}</dd>
          </dl>
        </Panel>
        <div className="flex justify-end"><button type="submit" className={adminBtnInk}>Enregistrer les préférences</button></div>
      </form>
    </div>
  );
}
