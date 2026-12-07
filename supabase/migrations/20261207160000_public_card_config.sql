-- Carte publique : les visiteurs non connectés ne peuvent pas lire public.organizations
-- (RLS réservée aux membres). La page publique ne recevait donc pas workspace_config :
-- modules inconnus → rubriques métier (santé, location…) masquées et ancien catalogue
-- « Nos réalisations » affiché à la place. Cette fonction ne renvoie que la partie
-- publique de la configuration, et seulement pour une carte publiée.
create or replace function public.touchcard_public_card_config(target_card uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'version', o.workspace_config->'version',
    'template', o.workspace_config->'template',
    'modules', o.workspace_config->'modules',
    'module_settings', o.workspace_config->'module_settings',
    'original_client_choices', jsonb_build_object(
      'activity_sector', o.workspace_config->'original_client_choices'->'activity_sector',
      'project_needs', jsonb_build_object('selected', o.workspace_config->'original_client_choices'->'project_needs'->'selected')
    ),
    'ai_suggestions', jsonb_build_object(
      'profile_draft', jsonb_build_object('categories', o.workspace_config->'ai_suggestions'->'profile_draft'->'categories')
    )
  ))
  from public.cards c
  join public.organizations o on o.id = c.organization_id
  where c.id = target_card and c.is_published = true;
$$;

revoke all on function public.touchcard_public_card_config(uuid) from public;
grant execute on function public.touchcard_public_card_config(uuid) to anon, authenticated;
