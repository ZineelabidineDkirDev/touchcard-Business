-- Abonnement annuel de l'espace business (cartes E-Business et Personnalisée).
-- La 1re année est incluse dans le prix de la carte, puis renouvellement chaque année.
-- À l'échéance : 15 jours de grâce, puis commandes / réservations / devis en ligne coupés.
-- La carte de contact reste toujours visible. Les cartes Contact et Avis Google n'ont pas d'abonnement.
-- Additif : aucune donnée existante n'est supprimée.

-- 1. Colonnes complémentaires sur la table existante (jamais utilisée jusqu'ici).
alter table public.subscriptions
  add column if not exists reminders jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();
create unique index if not exists subscriptions_organization_unique on public.subscriptions (organization_id);

-- 2. Historique des renouvellements encaissés (servira aussi aux factures).
create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  currency char(3) not null default 'MAD',
  period_start timestamptz not null,
  period_end timestamptz not null,
  paid_at timestamptz not null default now(),
  recorded_by uuid
);
create index if not exists subscription_payments_org_idx on public.subscription_payments (organization_id, paid_at desc);
alter table public.subscription_payments enable row level security;
drop policy if exists subscription_payments_member_read on public.subscription_payments;
create policy subscription_payments_member_read on public.subscription_payments for select to authenticated
  using (private.is_org_member(organization_id) or (select auth.jwt() ->> 'email') = 'zainmawada@gmail.com');
grant select on public.subscription_payments to authenticated;

-- Lecture : membres de l'organisation (bannière d'échéance) et administrateur de la plateforme.
drop policy if exists subscriptions_member_read on public.subscriptions;
create policy subscriptions_member_read on public.subscriptions for select to authenticated
  using (private.is_org_member(organization_id) or (select auth.jwt() ->> 'email') = 'zainmawada@gmail.com');

-- 3. Les espaces business créés à partir d'aujourd'hui reçoivent leur 1re année incluse.
create or replace function private.touchcard_create_space_subscription()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.workspace_config -> 'original_client_choices' ->> 'card_type', new.workspace_config ->> 'template') in ('e-business', 'service') then
    insert into public.subscriptions (organization_id, plan_code, status, current_period_start, current_period_end)
    values (new.id, 'espace', 'active', now(), now() + interval '1 year')
    on conflict (organization_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists touchcard_space_subscription on public.organizations;
create trigger touchcard_space_subscription after insert on public.organizations
  for each row execute function private.touchcard_create_space_subscription();

-- 4. Clients existants (vendus « sans abonnement ») : 1re échéance 1 an après leur paiement,
--    et jamais moins de 30 jours après la mise en place (le temps de recevoir les rappels).
insert into public.subscriptions (organization_id, plan_code, status, current_period_start, current_period_end)
select o.id, 'espace', 'active', coalesce(p.paid_at, o.created_at),
  greatest(coalesce(p.paid_at, o.created_at) + interval '1 year', now() + interval '30 days')
from public.organizations o
left join lateral (
  select pr.paid_at from public.prospect_requests pr
  where pr.user_id = o.owner_id order by pr.paid_at desc nulls last limit 1
) p on true
where coalesce(o.workspace_config -> 'original_client_choices' ->> 'card_type', o.workspace_config ->> 'template') in ('e-business', 'service')
  and o.slug not like 'demo-%'
on conflict (organization_id) do nothing;

-- 5. Commandes / réservations ouvertes ? (pas d'abonnement = toujours ouvert ; sinon échéance + 15 jours de grâce)
create or replace function private.touchcard_org_business_open(target_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.subscriptions s
    where s.organization_id = target_org and s.plan_code = 'espace'
      and s.current_period_end is not null and s.current_period_end + interval '15 days' < now()
  );
$$;
revoke all on function private.touchcard_org_business_open(uuid) from public;
grant execute on function private.touchcard_org_business_open(uuid) to anon, authenticated, service_role;

create or replace function public.touchcard_public_business_open(p_slug text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.touchcard_org_business_open(c.organization_id)
    from public.cards c where c.slug = p_slug and c.is_published = true limit 1), true);
$$;
revoke all on function public.touchcard_public_business_open(text) from public;
grant execute on function public.touchcard_public_business_open(text) to anon, authenticated;

-- 6. Administration (réservée au compte administrateur de la plateforme).
create or replace function public.touchcard_admin_renew_subscription(p_org uuid, p_amount numeric)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  sub public.subscriptions;
  new_start timestamptz;
  new_end timestamptz;
begin
  if (select auth.jwt() ->> 'email') is distinct from 'zainmawada@gmail.com' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_amount is null or p_amount < 0 or p_amount > 100000 then
    raise exception 'invalid amount' using errcode = '22023';
  end if;
  select * into sub from public.subscriptions where organization_id = p_org for update;
  if not found then
    raise exception 'no subscription' using errcode = 'P0002';
  end if;
  -- Renouvelé avant la fin de la grâce : on garde la date anniversaire. Sinon, nouvelle année à partir d'aujourd'hui.
  new_start := case when sub.current_period_end is not null and sub.current_period_end + interval '15 days' >= now()
                    then sub.current_period_end else now() end;
  new_end := new_start + interval '1 year';
  update public.subscriptions
    set current_period_start = new_start, current_period_end = new_end, status = 'active', reminders = '{}'::jsonb, updated_at = now()
    where organization_id = p_org;
  insert into public.subscription_payments (organization_id, amount, period_start, period_end, recorded_by)
    values (p_org, p_amount, new_start, new_end, auth.uid());
  return new_end;
end $$;
revoke all on function public.touchcard_admin_renew_subscription(uuid, numeric) from public;
grant execute on function public.touchcard_admin_renew_subscription(uuid, numeric) to authenticated;

create or replace function public.touchcard_admin_subscription_reminder(p_org uuid, p_step text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.jwt() ->> 'email') is distinct from 'zainmawada@gmail.com' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_step not in ('j30', 'j7', 'j0', 'grace') then
    raise exception 'invalid step' using errcode = '22023';
  end if;
  update public.subscriptions
    set reminders = reminders || jsonb_build_object(p_step, now()), updated_at = now()
    where organization_id = p_org;
end $$;
revoke all on function public.touchcard_admin_subscription_reminder(uuid, text) from public;
grant execute on function public.touchcard_admin_subscription_reminder(uuid, text) to authenticated;

-- 7. Prix du renouvellement (réglage admin) lisible par les clients connectés, pour le bandeau d'échéance.
create or replace function public.touchcard_renewal_price()
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce((select nullif(settings ->> 'renewalPrice', '')::numeric from public.platform_settings where id = 1), 299);
$$;
revoke all on function public.touchcard_renewal_price() from public;
grant execute on function public.touchcard_renewal_price() to authenticated;
