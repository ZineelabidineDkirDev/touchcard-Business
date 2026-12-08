import { createClient } from "@/lib/supabase/server";
import { loadPublicCardContact } from "@/lib/cards/public-contact";
import type { WalletCard } from "@/lib/wallet/config";

export async function loadWalletCard(slug: string): Promise<WalletCard | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("cards")
    .select("id,slug,full_name,job_title,company_name,website,avatar_url")
    .eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!data) return null;
  return { ...data, ...(await loadPublicCardContact(supabase, slug)) } as WalletCard;
}
