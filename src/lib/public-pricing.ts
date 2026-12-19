import { cacheLife, cacheTag } from "next/cache";
import { createClient as createPublicClient } from "@supabase/supabase-js";
import { normalizeSettings } from "@/lib/admin/settings";
import { DEFAULT_PUBLIC_PRICING, type PublicPricing } from "@/lib/public-pricing-shared";

export { DEFAULT_PUBLIC_PRICING, fillPrices, type PublicPricing } from "@/lib/public-pricing-shared";

export const PRICING_TAG = "public-pricing";

/** Mis en cache quelques minutes ; l'enregistrement des préférences admin le rafraîchit aussitôt. */
export async function getPublicPricing(): Promise<PublicPricing> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PRICING_TAG);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return DEFAULT_PUBLIC_PRICING;
  const { data, error } = await createPublicClient(url, key, { auth: { persistSession: false } }).rpc("public_pricing");
  // Tant que la fonction SQL n'est pas installée, on garde les tarifs par défaut.
  if (error || !data) return DEFAULT_PUBLIC_PRICING;
  const s = normalizeSettings(data);
  return { prices: s.prices, extraCardPrice: s.extraCardPrice, renewalPrice: s.renewalPrice, creationDelayHours: s.creationDelayHours };
}
