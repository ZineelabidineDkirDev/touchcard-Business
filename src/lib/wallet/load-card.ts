import { createClient } from "@/lib/supabase/server";
import type { WalletCard } from "@/lib/wallet/config";

export async function loadWalletCard(slug: string): Promise<WalletCard | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("cards")
    .select("id,slug,full_name,job_title,company_name,email,phone,website,avatar_url")
    .eq("slug", slug).eq("is_published", true).maybeSingle();
  return (data as WalletCard | null) ?? null;
}
