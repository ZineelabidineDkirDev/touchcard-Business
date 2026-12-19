"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { CARD_PRICES } from "@/lib/admin/request-status";
import { normalizeSettings } from "@/lib/admin/settings";
import { PRICING_TAG } from "@/lib/public-pricing";

export async function saveAdminPreferences(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const on = (name: string) => formData.get(name) === "on";
  const prices: Record<string, number> = {};
  for (const key of Object.keys(CARD_PRICES)) {
    const value = Math.round(Number(String(formData.get(`price_${key}`) ?? "").replace(/[^0-9.,]/g, "").replace(",", ".")));
    prices[key] = Number.isFinite(value) && value > 0 && value < 1_000_000 ? value : CARD_PRICES[key];
  }
  const settings = normalizeSettings({
    notify: { req: on("notify_req"), pay: on("notify_pay"), design: on("notify_design"), daily: on("notify_daily"), wa: on("notify_wa") },
    whatsappNumber: String(formData.get("whatsapp_number") ?? "").trim().slice(0, 30),
    remindAfterHours: Number(formData.get("remind_after")),
    messageTemplate: String(formData.get("message_template") ?? "").trim().slice(0, 1000),
    prices,
    extraCardPrice: (() => { const raw = String(formData.get("extra_card_price") ?? "").replace(/[^0-9]/g, ""); return raw === "" ? undefined : Number(raw); })(),
    creationDelayHours: Number(formData.get("creation_delay")),
    renewalPrice: Number(String(formData.get("renewal_price") ?? "").replace(/[^0-9]/g, "")),
  });

  const { error } = await supabase.from("platform_settings")
    .upsert({ id: 1, settings, updated_at: new Date().toISOString(), updated_by: user.id });
  if (error) {
    console.error("Admin settings save failed", error);
    redirect("/dashboard/settings?error=migration");
  }

  updateTag(PRICING_TAG);
  revalidatePath("/dashboard", "layout");
  revalidatePath("/");
  revalidatePath("/cgv");
  revalidatePath("/demande");
  redirect("/dashboard/settings?saved=1");
}
