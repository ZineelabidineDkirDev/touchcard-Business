import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * E-mail et téléphone d'une carte publiée, en respectant les choix « afficher » du titulaire.
 * Lus par la fonction touchcard_public_card_contact (les visiteurs n'ont plus accès aux colonnes).
 * Tant que la migration 20261208120000 n'est pas appliquée, lecture directe (ancien comportement).
 */
export async function loadPublicCardContact(supabase: SupabaseClient, slug: string): Promise<{ email: string | null; phone: string | null }> {
  const { data, error } = await supabase.rpc("touchcard_public_card_contact", { card_slug: slug });
  if (!error) {
    const contact = (data ?? {}) as { email?: string | null; phone?: string | null };
    return { email: contact.email ?? null, phone: contact.phone ?? null };
  }
  const { data: card } = await supabase.from("cards").select("email,phone,public_settings").eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!card) return { email: null, phone: null };
  const settings = (card.public_settings ?? {}) as Record<string, boolean>;
  return { email: settings.show_email === false ? null : card.email, phone: settings.show_phone === false ? null : card.phone };
}
