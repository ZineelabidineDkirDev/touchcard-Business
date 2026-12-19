-- Tarifs publics : les prix réglés dans l'admin (Préférences) sont lus par l'accueil, « Devenir client » et les CGV.
-- Ne révèle que les tarifs et le délai de création, jamais le reste des réglages.
create or replace function public.public_pricing()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'prices', coalesce(settings -> 'prices', '{}'::jsonb),
    'extraCardPrice', settings -> 'extraCardPrice',
    'renewalPrice', settings -> 'renewalPrice',
    'creationDelayHours', settings -> 'creationDelayHours'
  )
  from public.platform_settings
  where id = 1;
$$;

revoke all on function public.public_pricing() from public;
grant execute on function public.public_pricing() to anon, authenticated;
