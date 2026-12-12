"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { currentSiteUrl } from "@/lib/site-url";
import { notifyLatestWorkspaceRequest, notifyNewRequest } from "@/lib/email/new-request";
import { loadPublicCardConfig } from "@/lib/cards/public-config";

function field(data: FormData, key: string, max = 500) {
  return String(data.get(key) ?? "").trim().slice(0, max);
}

function localCasablancaToIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const [date, time] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const desired = Date.UTC(year, month - 1, day, hour, minute);
  let guess = new Date(desired);
  for (let index = 0; index < 3; index++) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(guess);
    const get = (key: string) => Number(parts.find((part) => part.type === key)?.value || 0);
    const observed = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
    guess = new Date(guess.getTime() + desired - observed);
  }
  return guess.toISOString();
}

async function getPublishedCard(slug: string, requiredModule: string) {
  if (!slug || !/^[a-z0-9-]{2,100}$/i.test(slug)) return null;
  const supabase = await createClient();
  const { data: card } = await supabase.from("cards")
    .select("id,organization_id,slug,is_published").eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!card) return null;
  const config = (await loadPublicCardConfig(supabase, card)) as { version?: number; modules?: string[] };
  if (config.version && !config.modules?.includes(requiredModule)) return null;
  return { supabase, card };
}


/** E-mail « nouvelle demande » au client TouchCard, envoyé après la réponse au visiteur. */
async function queueOwnerNotice(organizationId: string, kind: string, customerName: string, details: string[], path: string) {
  const origin = await currentSiteUrl();
  after(() => notifyNewRequest({ organizationId, kind, customerName, details, path, origin }));
}
const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export type PublicSubmitResult = { ok: boolean; message?: string };
const INVALID: PublicSubmitResult = { ok: false, message: "Vérifiez les informations saisies puis réessayez." };
function submitFailure(error: { code?: string; message?: string }): PublicSubmitResult {
  // Message de l'anti-spam (base de données) : on l'affiche tel quel au visiteur.
  if (error.code === "P0001" && error.message) return { ok: false, message: error.message };
  return { ok: false, message: "L’envoi n’a pas abouti. Réessayez dans un instant ou contactez directement l’établissement." };
}

export async function submitPublicAppointment(data: FormData) {
  const slug = field(data, "card_slug", 100);
  const ctx = await getPublishedCard(slug, "doctor_appointments");
  if (!ctx) return;
  const name = field(data, "customer_name", 140);
  const phone = field(data, "customer_phone", 40);
  const startsAt = field(data, "starts_at", 40);
  const reason = field(data, "message", 1000);
  const startsAtIso = localCasablancaToIso(startsAt);
  if (!name || !phone || !startsAtIso || new Date(startsAtIso).getTime() < Date.now()) return;
  const localDate = startsAt.slice(0, 10);
  const localTime = startsAt.slice(11, 16);
  const dayOfWeek = new Date(localDate + "T12:00:00Z").getUTCDay();
  const endTimeDate = new Date(new Date(startsAtIso).getTime() + 30 * 60000);
  const endLocalTime = endTimeDate.toLocaleTimeString("en-GB", { timeZone: "Africa/Casablanca", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const { data: rules, error: rulesError } = await ctx.supabase.from("business_availability_rules")
    .select("specific_date,day_of_week,starts_at,ends_at,is_available")
    .eq("organization_id", ctx.card.organization_id);
  if (rulesError) { console.error("Business availability lookup failed", rulesError); return; }
  if (rules?.length) {
    const dateRules = rules.filter((rule: any) => rule.specific_date === localDate);
    const applicable = dateRules.length ? dateRules : rules.filter((rule: any) => rule.specific_date === null && rule.day_of_week === dayOfWeek);
    const allowed = applicable.some((rule: any) => rule.is_available
      && String(rule.starts_at).slice(0, 5) <= localTime
      && String(rule.ends_at).slice(0, 5) >= endLocalTime);
    if (!allowed) return;
  }
  const { error } = await ctx.supabase.from("business_appointments").insert({
    organization_id: ctx.card.organization_id, card_id: ctx.card.id,
    appointment_type: "consultation", customer_name: name,
    customer_email: field(data, "customer_email", 180) || null,
    customer_phone: phone, starts_at: startsAtIso,
    message: reason || null, status: "pending", source: "public_card",
  });
  if (error) console.error("Public appointment submission failed", error);
  else await queueOwnerNotice(ctx.card.organization_id, "Nouveau rendez-vous", name, [`Le ${when(startsAtIso)}`, `Tél. ${phone}`, reason], "/dashboard/modules");
  revalidatePath("/dashboard/modules");
}

export async function submitPublicGymRegistration(data: FormData): Promise<PublicSubmitResult> {
  const ctx = await getPublishedCard(field(data, "card_slug", 100), "gym_registration");
  if (!ctx) return { ok: false, message: "Ce formulaire n’est plus disponible." };
  const fullName = field(data, "full_name", 140);
  const phone = field(data, "phone", 40);
  if (!fullName || !phone) return INVALID;
  const planId = field(data, "membership_plan_id", 80);
  if (planId) {
    const { data: plan } = await ctx.supabase.from("gym_membership_plans").select("id")
      .eq("id", planId).eq("organization_id", ctx.card.organization_id).eq("is_active", true).maybeSingle();
    if (!plan) return INVALID;
  }
  const { error } = await ctx.supabase.from("gym_registrations").insert({
    organization_id: ctx.card.organization_id, card_id: ctx.card.id,
    membership_plan_id: planId || null, full_name: fullName,
    email: field(data, "email", 180) || null, phone,
    preferred_start_date: field(data, "preferred_start_date", 10) || null,
    fitness_goals: field(data, "fitness_goals", 1000) || null,
    status: "pending",
  });
  if (error) { console.error("Public gym registration failed", error); return submitFailure(error); }
  await queueOwnerNotice(ctx.card.organization_id, "Nouvelle inscription", fullName, [`Tél. ${phone}`], "/dashboard/modules");
  revalidatePath("/dashboard/modules");
  return { ok: true };
}

export async function submitPublicSchoolEnrollment(data: FormData): Promise<PublicSubmitResult> {
  const ctx = await getPublishedCard(field(data, "card_slug", 100), "school_registration");
  if (!ctx) return { ok: false, message: "Ce formulaire n’est plus disponible." };
  const studentName = field(data, "student_name", 140);
  const guardianPhone = field(data, "guardian_phone", 40);
  if (!studentName || !guardianPhone) return INVALID;
  const programId = field(data, "program_id", 80);
  if (programId) {
    const { data: program } = await ctx.supabase.from("school_programs").select("id")
      .eq("id", programId).eq("organization_id", ctx.card.organization_id).eq("is_active", true).maybeSingle();
    if (!program) return INVALID;
  }
  const { error } = await ctx.supabase.from("school_enrollments").insert({
    organization_id: ctx.card.organization_id, card_id: ctx.card.id,
    program_id: programId || null, student_name: studentName,
    student_birth_date: field(data, "student_birth_date", 10) || null,
    student_email: field(data, "student_email", 180) || null,
    student_phone: field(data, "student_phone", 40) || null,
    guardian_name: field(data, "guardian_name", 140) || null,
    guardian_email: field(data, "guardian_email", 180) || null,
    guardian_phone: guardianPhone,
    previous_education: field(data, "previous_education", 500) || null,
    message: field(data, "message", 1000) || null,
    status: "pending",
  });
  if (error) { console.error("Public school enrollment failed", error); return submitFailure(error); }
  await queueOwnerNotice(ctx.card.organization_id, "Nouvelle demande d’inscription", studentName, [`Tél. ${guardianPhone}`], "/dashboard/modules");
  revalidatePath("/dashboard/modules");
  return { ok: true };
}

/** Appelé par le formulaire public après une commande, réservation ou demande de devis réussie. */
export async function notifyPublicWorkspaceRequest(slug: string) {
  const origin = await currentSiteUrl();
  after(() => notifyLatestWorkspaceRequest(String(slug).slice(0, 100), origin));
}
