import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Configuration publique de l'espace d'une carte publiée (modules, réglages des modules, secteur…).
 * Passe par la fonction SQL touchcard_public_card_config, lisible par les visiteurs non connectés ;
 * à défaut (migration pas encore appliquée), lecture directe de organizations (membres connectés).
 */
export async function loadPublicCardConfig(supabase: SupabaseClient, card: { id: string; organization_id: string }) {
  const { data, error } = await supabase.rpc("touchcard_public_card_config", { target_card: card.id });
  if (!error && data && typeof data === "object") return data as Record<string, unknown>;
  const { data: organization } = await supabase.from("organizations").select("workspace_config").eq("id", card.organization_id).maybeSingle();
  return (organization?.workspace_config ?? {}) as Record<string, unknown>;
}
