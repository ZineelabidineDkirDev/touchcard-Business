import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { getServiceChoice, getServiceChoices } from "@/lib/cards/service-choice-registry";
import { adminStatusKey, CARD_LABELS, cardQuantity, formatDh, orderAmount } from "@/lib/admin/request-status";
import { getAdminSettings } from "@/lib/admin/settings";
import { AdminRequests, type AdminRequestRow } from "@/components/dashboard/admin-requests";

type Query = {
  q?: string; filter?: string; sel?: string; created?: string; verified?: string; already_created?: string; approval_required?: string;
  provision_error?: string; resynced?: string; resync_error?: string; reconfigured?: string; reconfigure_error?: string; payment_error?: string;
};

type ProspectRecord = {
  id: string; user_id: string | null; full_name: string; city: string | null; email: string; phone: string; card_type: string;
  activity_sector: string | null; project_needs: { selected?: string[]; design?: { mode?: string; cover_id?: string | null; files?: string[] } | null } | null;
  logo_url?: string | null; business_address?: string | null; customization_requested: boolean | null; brand_name: string | null;
  status: string; admin_notes: string | null; password_initialized: boolean | null; client_access_enabled: boolean | null; created_at: string;
  payment_status?: string | null; quantity?: number | null;
};

function relativeDate(iso: string, now: Date) {
  const date = new Date(iso);
  const minutes = Math.round((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24 && date.getDate() === now.getDate()) return `il y a ${hours} h`;
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "hier";
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Casablanca" }).format(date);
}

function noticeOf(q: Query): { tone: "ok" | "error" | "info"; text: string } | null {
  if (q.created === "1") return { tone: "ok", text: q.verified === "1" ? "Espace client créé et vérifié : compte, accès, organisation, carte NFC et modules requis confirmés." : "L’espace client a été créé." };
  if (q.provision_error === "1") return { tone: "error", text: "La demande est validée, mais la création automatique de l’espace a rencontré un problème. Consultez la note de la demande puis utilisez « Configurer l’espace client ». Surveillez le délai d’une heure." };
  if (q.payment_error === "1") return { tone: "error", text: "Le statut de paiement n’a pas pu être enregistré. Vérifiez que la migration « prospect_payment_status » est appliquée sur Supabase." };
  if (q.resynced === "1") return { tone: "ok", text: "Profil resynchronisé : tous les choix de la demande sont activés." };
  if (q.reconfigured === "1") return { tone: "ok", text: "Espace reconfiguré : modules, champs et sections correspondent au nouveau choix." };
  if (q.reconfigure_error === "1") return { tone: "error", text: "La reconfiguration a échoué. Vérifiez que l’espace client existe puis réessayez." };
  if (q.resync_error === "1") return { tone: "error", text: "La resynchronisation a échoué. Vérifiez que l’espace client existe puis réessayez." };
  if (q.approval_required === "1") return { tone: "info", text: "Validez d’abord la demande avant de configurer son espace client." };
  if (q.already_created === "1") return { tone: "info", text: "Cette demande est déjà liée à un compte client." };
  return null;
}

export default async function ProspectsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await connection();
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  // « * » : la page reste fonctionnelle même si la migration paiement n'est pas encore appliquée.
  const [{ data: prospects, error }, { data: organizations }, settings] = await Promise.all([
    supabase.from("prospect_requests").select("*").order("created_at", { ascending: false }),
    supabase.from("organizations").select("owner_id"),
    getAdminSettings(supabase),
  ]);
  const owners = new Set((organizations ?? []).map((o) => o.owner_id));
  const now = new Date();

  const rows: AdminRequestRow[] = ((prospects ?? []) as ProspectRecord[]).map((p) => {
    const selected = Array.isArray(p.project_needs?.selected) ? p.project_needs.selected : [];
    const choice = selected[0] ? getServiceChoice(selected[0]) : null;
    const qty = cardQuantity(p);
    const card = CARD_LABELS[p.card_type] ?? p.card_type;
    const hasModule = p.card_type === "e-business" || p.card_type === "service";
    return {
      id: p.id, ref: `TC-${p.id.slice(0, 8).toUpperCase()}`, name: p.full_name, brand: p.brand_name ?? "", city: p.city ?? "",
      cardType: p.card_type, card: qty > 1 ? `${card} × ${qty}` : card, price: settings.prices[p.card_type] ? formatDh(orderAmount(settings.prices[p.card_type], qty, settings.extraCardPrice)) : "—", sector: p.activity_sector ?? "—",
      key: adminStatusKey(p), when: relativeDate(p.created_at, now), email: p.email, phone: p.phone, custom: Boolean(p.customization_requested),
      formula: hasModule ? choice?.label ?? "À définir" : `Non applicable — ${card}`,
      module: hasModule ? (choice ? choice.description.replace(/\.$/, "") : "Prestations et demandes de devis") : `Aucun (offre ${card})`,
      adminNotes: p.admin_notes ?? "", hasUser: Boolean(p.user_id), hasWorkspace: Boolean(p.user_id && owners.has(p.user_id)),
      passwordInitialized: Boolean(p.password_initialized), accessEnabled: Boolean(p.client_access_enabled),
      logoUrl: p.logo_url ?? "", address: p.business_address ?? "",
      design: p.project_needs?.design && (p.project_needs.design.mode === "template" || p.project_needs.design.mode === "upload")
        ? { mode: p.project_needs.design.mode, coverId: p.project_needs.design.cover_id ?? null, files: Array.isArray(p.project_needs.design.files) ? p.project_needs.design.files : [] }
        : null,
      serviceChoices: getServiceChoices(String(p.activity_sector ?? "")).map((c) => ({ id: c.id, label: c.label })), selectedService: selected[0] ?? "",
    };
  });

  const notice = error ? { tone: "error" as const, text: "Impossible de charger les demandes. Vérifiez que la migration prospect_requests est appliquée." } : noticeOf(query);
  const filter = query.filter ?? "all";

  return (
    <AdminRequests key={`${filter}-${query.q ?? ""}`} rows={rows} initialFilter={filter} initialQuery={query.q ?? ""} initialSel={query.sel ?? ""}
      activeClients={rows.filter((r) => r.accessEnabled).length} notice={notice} />
  );
}
