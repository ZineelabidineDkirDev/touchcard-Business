import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { CARD_LABELS, formatDh } from "@/lib/admin/request-status";
import { getAdminSettings } from "@/lib/admin/settings";
import { durationLabel, relativeDate } from "@/lib/admin/card-look";
import { AdminDesigns, type DesignRow } from "@/components/dashboard/admin-designs";

const TEMPLATE_NAMES: Record<string, string> = {
  midnight: "Midnight Executive", minimal: "Pure Minimal", studio: "Studio Creative", "service-pro": "Service Pro", atelier: "Atelier Signature",
  business: "Commerce One", market: "Market Modern", "google-review-pro": "Review Signature", "google-review-minimal": "Review Minimal",
};

type DesignRequest = { id: string; user_id: string; organization_id: string; template_id: string; card_type: string; notes: string | null; status: string; admin_note?: string | null; created_at: string; updated_at: string };
type Prospect = { user_id: string | null; full_name: string; brand_name: string | null; activity_sector: string | null; city: string | null; phone: string };

export default async function DesignRequestsPage({ searchParams }: { searchParams: Promise<{ sel?: string; review_error?: string }> }) {
  await connection();
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const { data: requests, error } = await supabase.from("card_design_requests").select("*").order("created_at", { ascending: false }).limit(200);
  const list = (requests ?? []) as DesignRequest[];
  const userIds = [...new Set(list.map((r) => r.user_id))];
  const orgIds = [...new Set(list.map((r) => r.organization_id))];
  const [{ data: prospects }, { data: organizations }, { data: cards }, settings] = await Promise.all([
    userIds.length ? supabase.from("prospect_requests").select("user_id,full_name,brand_name,activity_sector,city,phone").in("user_id", userIds) : Promise.resolve({ data: [] as Prospect[] }),
    orgIds.length ? supabase.from("organizations").select("id,name").in("id", orgIds) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    orgIds.length ? supabase.from("cards").select("organization_id,slug,is_published").in("organization_id", orgIds).order("created_at") : Promise.resolve({ data: [] as { organization_id: string; slug: string; is_published: boolean }[] }),
    getAdminSettings(supabase),
  ]);
  const byUser = new Map(((prospects ?? []) as Prospect[]).map((p) => [p.user_id, p]));
  const orgName = new Map((organizations ?? []).map((o) => [o.id, o.name]));
  const now = new Date();

  const rows: DesignRow[] = list.map((r) => {
    const p = byUser.get(r.user_id);
    const card = (cards ?? []).find((c) => c.organization_id === r.organization_id);
    const label = CARD_LABELS[r.card_type] ?? r.card_type;
    const price = settings.prices[r.card_type];
    return {
      id: r.id, template: TEMPLATE_NAMES[r.template_id] ?? r.template_id, cardType: r.card_type,
      name: p?.full_name ?? "Client", biz: orgName.get(r.organization_id) || p?.brand_name || p?.full_name || "Espace client",
      tag: [p?.activity_sector, p?.city].filter(Boolean).join(" · ") || label, phone: p?.phone ?? "",
      status: (["pending", "revision_requested", "approved", "rejected"].includes(r.status) ? r.status : "pending") as DesignRow["status"],
      when: relativeDate(r.created_at, now), note: r.notes?.trim() || "Aucune précision fournie.", adminNote: r.admin_note ?? "",
      offer: price ? `${label} · ${formatDh(price)}` : label, publicSlug: card?.is_published ? card.slug : "",
    };
  });

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const reviewed = list.filter((r) => r.status !== "pending");
  const delays = reviewed.map((r) => new Date(r.updated_at).getTime() - new Date(r.created_at).getTime()).filter((ms) => ms >= 0);
  const kpis = {
    validatedMonth: list.filter((r) => r.status === "approved" && new Date(r.updated_at) >= monthStart).length,
    delay: durationLabel(delays.length ? delays.reduce((a, b) => a + b, 0) / delays.length : null),
  };
  const notice = error ? "Impossible de charger les demandes de design. Vérifiez que la migration des modèles est appliquée."
    : query.review_error === "1" ? "La décision n’a pas pu être enregistrée. Vérifiez que la carte du client existe et que la fonction « review-card-design-request » est déployée." : "";

  return <AdminDesigns rows={rows} kpis={kpis} initialSel={query.sel ?? ""} notice={notice} />;
}
