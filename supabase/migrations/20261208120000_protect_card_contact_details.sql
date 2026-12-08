-- Les visiteurs non connectés pouvaient lire en une seule requête l'e-mail et le téléphone de TOUTES
-- les cartes publiées, même quand le titulaire avait choisi de les masquer sur sa carte.
-- Correctif : le rôle anon ne lit plus les colonnes email et phone de public.cards ;
-- la carte publique les obtient par une fonction qui respecte les choix « afficher l'e-mail /
-- afficher le téléphone » du titulaire, pour une seule carte à la fois.

revoke select on public.cards from anon;
grant select (
  id, organization_id, slug, full_name, job_title, company_name, bio, website,
  avatar_url, cover_url, theme, public_fields, public_settings, is_published, created_at, updated_at
) on public.cards to anon;

create or replace function public.touchcard_public_card_contact(card_slug text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'email', case when coalesce((c.public_settings->>'show_email')::boolean, true) then c.email end,
    'phone', case when coalesce((c.public_settings->>'show_phone')::boolean, true) then c.phone end
  )
  from public.cards c
  where c.slug = card_slug and c.is_published = true
  limit 1;
$$;
revoke all on function public.touchcard_public_card_contact(text) from public;
grant execute on function public.touchcard_public_card_contact(text) to anon, authenticated;
