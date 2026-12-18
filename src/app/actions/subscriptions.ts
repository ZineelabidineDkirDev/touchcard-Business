"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";

async function adminClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");
  return supabase;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Enregistre le paiement du renouvellement : +1 an (date anniversaire conservée si renouvelé pendant la grâce). */
export async function renewSubscription(formData: FormData) {
  const org = String(formData.get("organization_id") ?? "");
  const amount = Math.round(Number(String(formData.get("amount") ?? "").replace(/[^0-9]/g, "")));
  if (!UUID.test(org) || !Number.isFinite(amount) || amount < 0) redirect("/dashboard/subscriptions?error=invalid");
  const supabase = await adminClient();
  const { error } = await supabase.rpc("touchcard_admin_renew_subscription", { p_org: org, p_amount: amount });
  if (error) {
    console.error("Subscription renewal failed", { org, code: error.code, message: error.message });
    redirect(`/dashboard/subscriptions?sel=${org}&error=renew`);
  }
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/subscriptions?sel=${org}&renewed=1`);
}

/** Note le rappel comme envoyé, puis ouvre WhatsApp avec le message prérempli. */
export async function sendSubscriptionReminder(formData: FormData) {
  const org = String(formData.get("organization_id") ?? "");
  const step = String(formData.get("step") ?? "");
  const link = String(formData.get("link") ?? "");
  if (!UUID.test(org) || !["j30", "j7", "j0", "grace"].includes(step) || !link.startsWith("https://wa.me/")) redirect("/dashboard/subscriptions?error=invalid");
  const supabase = await adminClient();
  const { error } = await supabase.rpc("touchcard_admin_subscription_reminder", { p_org: org, p_step: step });
  if (error) {
    console.error("Subscription reminder failed", { org, code: error.code, message: error.message });
    redirect(`/dashboard/subscriptions?sel=${org}&error=remind`);
  }
  revalidatePath("/dashboard", "layout");
  redirect(link);
}
