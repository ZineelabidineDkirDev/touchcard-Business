"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { subscriptionState } from "@/lib/subscription";

type ModuleContext = { supabase: Awaited<ReturnType<typeof createClient>>; organizationId: string; modules: string[] };

async function getModuleContext(required: string[], match: "all" | "any" = "all"): Promise<ModuleContext | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: membership } = await supabase.from("organization_members")
    .select("organization_id,role").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership?.organization_id || !["organization_admin", "manager", "super_admin"].includes(String(membership.role))) return null;
  const { data: organization } = await supabase.from("organizations")
    .select("workspace_config").eq("id", membership.organization_id).maybeSingle();
  const config = (organization?.workspace_config ?? {}) as { version?: number; modules?: string[] };
  const modules = Array.isArray(config.modules) ? config.modules : [];
  if (config.version && required.length && !(match === "any" ? required.some((id) => modules.includes(id)) : required.every((id) => modules.includes(id)))) return null;
  // Abonnement expiré (après la grâce) : l'espace passe en lecture seule.
  const { data: subscription } = await supabase.from("subscriptions").select("current_period_end")
    .eq("organization_id", membership.organization_id).eq("plan_code", "espace").maybeSingle();
  if (subscription?.current_period_end && subscriptionState(subscription.current_period_end, null).key === "expired") return null;
  return { supabase, organizationId: membership.organization_id, modules };
}

function value(data: FormData, key: string, max = 500) {
  return String(data.get(key) ?? "").trim().slice(0, max);
}
function safeImageUrl(raw: string) {
  try { const url = new URL(raw); return ["https:", "http:"].includes(url.protocol) ? url.toString() : null; } catch { return null; }
}
function numeric(data: FormData, key: string, fallback = 0) {
  const n = Number(value(data, key));
  return Number.isFinite(n) ? n : fallback;
}

export async function createBusinessCatalogItem(data: FormData) {
  const itemType = value(data, "item_type");
  if (!["service", "menu", "room"].includes(itemType)) return;
  const moduleId = itemType === "room" ? "room_catalog" : "service_catalog";
  const ctx = await getModuleContext([moduleId]);
  if (!ctx) return;
  const name = value(data, "name", 140);
  if (!name) return;
  const { error } = await ctx.supabase.from("business_catalog_items").insert({
    organization_id: ctx.organizationId, item_type: itemType, name,
    description: value(data, "description"), price: numeric(data, "price"),
    currency: value(data, "currency", 3) || "MAD",
    image_url: safeImageUrl(value(data, "image_url", 1000)),
    duration_minutes: numeric(data, "duration_minutes") || null,
    capacity: numeric(data, "capacity") || null,
  });
  if (error) console.error("Catalog item creation failed", error);
  revalidatePath("/dashboard/modules");
}

export async function updateBusinessCatalogItem(data: FormData) {
  const id = value(data, "id", 80);
  const itemType = value(data, "item_type");
  if (!id || !["service", "menu", "room"].includes(itemType)) return;
  const moduleId = itemType === "room" ? "room_catalog" : "service_catalog";
  const ctx = await getModuleContext([moduleId]);
  if (!ctx) return;
  const name = value(data, "name", 140);
  if (!name) return;
  const { error } = await ctx.supabase.from("business_catalog_items").update({
    item_type: itemType,
    name,
    description: value(data, "description"),
    price: Math.max(0, numeric(data, "price")),
    currency: value(data, "currency", 3) || "MAD",
    image_url: safeImageUrl(value(data, "image_url", 1000)),
    duration_minutes: numeric(data, "duration_minutes") || null,
    capacity: numeric(data, "capacity") || null,
    updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Catalog item update failed", error);
  revalidatePath("/dashboard/modules");
  revalidatePath("/dashboard/cards");
}

export async function deleteBusinessCatalogItem(data: FormData) {
  const id = value(data, "id", 80);
  if (!id) return;
  const ctx = await getModuleContext(["service_catalog", "room_catalog"], "any");
  if (!ctx) return;
  const { error } = await ctx.supabase.from("business_catalog_items").delete()
    .eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Catalog item deletion failed", error);
  revalidatePath("/dashboard/modules");
  revalidatePath("/dashboard/cards");
}

export async function setBusinessCatalogItemVisibility(data: FormData) {
  const id = value(data, "id", 80);
  const itemType = value(data, "item_type");
  if (!id || !["service", "menu", "room"].includes(itemType)) return;
  const ctx = await getModuleContext([itemType === "room" ? "room_catalog" : "service_catalog"]);
  if (!ctx) return;
  const { error } = await ctx.supabase.from("business_catalog_items").update({
    is_active: value(data, "is_active") === "true", updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Catalog publication update failed", error);
  revalidatePath("/dashboard/modules"); revalidatePath("/dashboard/cards");
}

export async function createAvailabilityRule(data: FormData) {
  const ctx = await getModuleContext(["availability_calendar"]);
  if (!ctx) return;
  const day = value(data, "day_of_week");
  const specificDate = value(data, "specific_date");
  const startsAt = value(data, "starts_at", 5);
  const endsAt = value(data, "ends_at", 5);
  if ((!specificDate && day === "") || !startsAt || !endsAt || startsAt >= endsAt) return;
  const { error } = await ctx.supabase.from("business_availability_rules").insert({
    organization_id: ctx.organizationId,
    day_of_week: specificDate ? null : Number(day),
    specific_date: specificDate || null,
    starts_at: startsAt, ends_at: endsAt,
    slot_minutes: Math.max(5, Math.min(240, numeric(data, "slot_minutes", 30))),
    capacity: Math.max(1, Math.min(500, numeric(data, "capacity", 1))),
    is_available: true,
  });
  if (error) console.error("Availability rule creation failed", error);
  revalidatePath("/dashboard/modules");
  revalidatePath("/dashboard/calendar");
}

export async function setBusinessAvailabilityRuleState(data: FormData) {
  const ctx = await getModuleContext(["availability_calendar"]);
  if (!ctx) return;
  const id = value(data, "id", 80);
  if (!id) return;
  const { error } = await ctx.supabase.from("business_availability_rules").update({
    is_available: value(data, "is_available") === "true", updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Business availability update failed", error);
  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard/modules");
}

export async function createGymPlan(data: FormData) {
  const ctx = await getModuleContext(["gym_registration"]);
  if (!ctx) return;
  const name = value(data, "name", 140);
  if (!name) return;
  const benefits = value(data, "benefits").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const { error } = await ctx.supabase.from("gym_membership_plans").insert({
    organization_id: ctx.organizationId, name, description: value(data, "description"),
    price: numeric(data, "price"), currency: value(data, "currency", 3) || "MAD",
    duration_days: Math.max(1, Math.min(3650, numeric(data, "duration_days", 30))), benefits,
  });
  if (error) console.error("Gym plan creation failed", error);
  revalidatePath("/dashboard/modules");
}

export async function updateGymPlan(data: FormData) {
  const id = value(data, "id", 80), name = value(data, "name", 140);
  const ctx = await getModuleContext(["gym_registration"]);
  if (!ctx || !id || !name) return;
  const benefits = value(data, "benefits").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const { error } = await ctx.supabase.from("gym_membership_plans").update({
    name, description: value(data, "description"), price: Math.max(0, numeric(data, "price")),
    currency: value(data, "currency", 3) || "MAD", duration_days: Math.max(1, Math.min(3650, numeric(data, "duration_days", 30))),
    benefits, updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Gym plan update failed", error);
  revalidatePath("/dashboard/modules"); revalidatePath("/dashboard/cards");
}

export async function setGymPlanVisibility(data: FormData) {
  const id = value(data, "id", 80), ctx = await getModuleContext(["gym_registration"]);
  if (!ctx || !id) return;
  const { error } = await ctx.supabase.from("gym_membership_plans").update({
    is_active: value(data, "is_active") === "true", updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Gym plan visibility update failed", error);
  revalidatePath("/dashboard/modules"); revalidatePath("/dashboard/cards");
}

export async function createSchoolProgram(data: FormData) {
  const ctx = await getModuleContext(["school_registration"]);
  if (!ctx) return;
  const title = value(data, "title", 160);
  if (!title) return;
  const { error } = await ctx.supabase.from("school_programs").insert({
    organization_id: ctx.organizationId, title, description: value(data, "description"),
    duration_label: value(data, "duration_label", 100),
    price: value(data, "price") === "" ? null : numeric(data, "price"),
    currency: value(data, "currency", 3) || "MAD",
    capacity: numeric(data, "capacity") || null,
    start_date: value(data, "start_date") || null, end_date: value(data, "end_date") || null,
  });
  if (error) console.error("School program creation failed", error);
  revalidatePath("/dashboard/modules");
}

export async function updateSchoolProgram(data: FormData) {
  const id = value(data, "id", 80), title = value(data, "title", 160);
  const ctx = await getModuleContext(["school_registration"]);
  if (!ctx || !id || !title) return;
  const { error } = await ctx.supabase.from("school_programs").update({
    title, description: value(data, "description"), duration_label: value(data, "duration_label", 100),
    price: value(data, "price") === "" ? null : Math.max(0, numeric(data, "price")),
    currency: value(data, "currency", 3) || "MAD", capacity: numeric(data, "capacity") || null,
    start_date: value(data, "start_date") || null, end_date: value(data, "end_date") || null,
    updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("School program update failed", error);
  revalidatePath("/dashboard/modules"); revalidatePath("/dashboard/cards");
}

export async function setSchoolProgramVisibility(data: FormData) {
  const id = value(data, "id", 80), ctx = await getModuleContext(["school_registration"]);
  if (!ctx || !id) return;
  const { error } = await ctx.supabase.from("school_programs").update({
    is_active: value(data, "is_active") === "true", updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("School program visibility update failed", error);
  revalidatePath("/dashboard/modules"); revalidatePath("/dashboard/cards");
}

async function updateStatus(table: string, id: string, status: string, modules: string[]) {
  const ctx = await getModuleContext(modules, "any");
  const allowed = table === "business_appointments" ? ["pending", "confirmed", "completed", "rejected", "cancelled"] : table === "gym_registrations" ? ["pending", "contacted", "approved", "active", "rejected", "cancelled"] : ["pending", "under_review", "accepted", "enrolled", "rejected", "cancelled"];
  if (!ctx || !id || !allowed.includes(status)) return;
  const { error } = await (ctx.supabase.from(table as never) as any).update({ status, updated_at: new Date().toISOString() })
    .eq("id", id).eq("organization_id", ctx.organizationId);
  if (error) console.error("Business module status update failed", error);
  revalidatePath("/dashboard/modules");
}

export async function updateAppointmentStatus(data: FormData) {
  await updateStatus("business_appointments", value(data, "id"), value(data, "status"), ["bookings"]);
}
export async function updateGymRegistrationStatus(data: FormData) {
  await updateStatus("gym_registrations", value(data, "id"), value(data, "status"), ["gym_registration"]);
}
export async function updateSchoolEnrollmentStatus(data: FormData) {
  await updateStatus("school_enrollments", value(data, "id"), value(data, "status"), ["school_registration"]);
}

/* ---------- Métiers créatifs : projets (portfolio), musique (titres / albums), événements (billetterie) ---------- */
const CREATIVE_TYPES: Record<string, string> = { project: "gallery", track: "music", event: "music" };

function safeLink(raw: string) {
  const url = safeImageUrl(raw);
  return url && url.startsWith("https://") ? url : null;
}

export async function createCreativeItem(data: FormData) {
  const itemType = value(data, "item_type");
  const moduleId = CREATIVE_TYPES[itemType];
  if (!moduleId) return;
  const ctx = await getModuleContext([moduleId]);
  if (!ctx) return;
  const name = value(data, "name", 140);
  if (!name) return;
  const metadata: Record<string, unknown> = {};
  if (itemType === "project") {
    let images: string[] = [];
    try { images = JSON.parse(value(data, "images", 20000) || "[]"); } catch { images = []; }
    metadata.images = (Array.isArray(images) ? images : []).map((url) => safeImageUrl(String(url))).filter(Boolean).slice(0, 24);
    metadata.category = value(data, "category", 80) || null;
    metadata.location = value(data, "location", 120) || null;
    metadata.date = /^\d{4}-\d{2}(-\d{2})?$/.test(value(data, "date", 10)) ? value(data, "date", 10) : null;
  }
  if (itemType === "track") {
    metadata.kind = value(data, "kind") === "album" ? "album" : "track";
    metadata.url = safeLink(value(data, "url", 1000));
    metadata.year = /^\d{4}$/.test(value(data, "year", 4)) ? value(data, "year", 4) : null;
  }
  if (itemType === "event") {
    const startsAt = value(data, "starts_at", 16);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startsAt)) return;
    metadata.starts_at = startsAt; // heure locale du Maroc (affichée telle quelle)
    metadata.venue = value(data, "venue", 140) || null;
    metadata.city = value(data, "city", 80) || null;
    metadata.ticket_url = safeLink(value(data, "ticket_url", 1000));
  }
  const { error } = await ctx.supabase.from("business_catalog_items").insert({
    organization_id: ctx.organizationId, item_type: itemType, name,
    description: value(data, "description"), price: Math.max(0, numeric(data, "price")),
    currency: "MAD",
    image_url: safeImageUrl(value(data, "image_url", 1000)) ?? (Array.isArray(metadata.images) ? (metadata.images as string[])[0] ?? null : null),
    capacity: itemType === "event" ? (numeric(data, "capacity") || null) : null,
    metadata,
  });
  if (error) console.error("Creative item creation failed", error);
  revalidatePath("/dashboard/modules");
}

export async function deleteCreativeItem(data: FormData) {
  const id = value(data, "id", 80);
  const moduleId = CREATIVE_TYPES[value(data, "item_type")];
  if (!id || !moduleId) return;
  const ctx = await getModuleContext([moduleId]);
  if (!ctx) return;
  const { error } = await ctx.supabase.from("business_catalog_items").delete()
    .eq("id", id).eq("organization_id", ctx.organizationId).in("item_type", ["project", "track", "event"]);
  if (error) console.error("Creative item deletion failed", error);
  revalidatePath("/dashboard/modules");
}

export async function setCreativeItemVisibility(data: FormData) {
  const id = value(data, "id", 80);
  const moduleId = CREATIVE_TYPES[value(data, "item_type")];
  if (!id || !moduleId) return;
  const ctx = await getModuleContext([moduleId]);
  if (!ctx) return;
  const { error } = await ctx.supabase.from("business_catalog_items").update({
    is_active: value(data, "is_active") === "true", updated_at: new Date().toISOString(),
  }).eq("id", id).eq("organization_id", ctx.organizationId).in("item_type", ["project", "track", "event"]);
  if (error) console.error("Creative item visibility failed", error);
  revalidatePath("/dashboard/modules");
}
