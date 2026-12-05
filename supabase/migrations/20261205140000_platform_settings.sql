-- Réglages de l'espace admin (maquette « Préférences ») : alertes, paiement WhatsApp, tarifs, délai de création.
create table if not exists public.platform_settings (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.platform_settings enable row level security;
grant select, insert, update on public.platform_settings to authenticated;

drop policy if exists platform_settings_admin_all on public.platform_settings;
create policy platform_settings_admin_all on public.platform_settings
  for all to authenticated
  using (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'zainmawada@gmail.com')
  with check (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'zainmawada@gmail.com');

insert into public.platform_settings (id) values (1) on conflict (id) do nothing;
