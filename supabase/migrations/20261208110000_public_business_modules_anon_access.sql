-- Carte publique (QR / NFC) : les visiteurs non connectés ne voyaient ni le menu, ni les prestations,
-- ni les chambres, ni les abonnements de salle, ni les formations, ni les horaires de réservation,
-- et leurs inscriptions étaient refusées.
-- Cause : les règles RLS de ces tables lisaient public.organizations, que le rôle anon ne peut pas lire.
-- Correctif : même méthode que pour la santé et la location de voitures (migration 20261114024742) —
-- une fonction « security definer » qui ne répond que oui / non, sans exposer la configuration.

create or replace function private.touchcard_org_public_module(target_org uuid, module_key text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(
    select 1 from public.cards c join public.organizations o on o.id = c.organization_id
    where c.organization_id = target_org and c.is_published = true
      and o.workspace_config->'modules' ? module_key
  );
$$;
revoke all on function private.touchcard_org_public_module(uuid, text) from public;
grant execute on function private.touchcard_org_public_module(uuid, text) to anon, authenticated;

-- Lecture publique
drop policy if exists business_catalog_items_read on public.business_catalog_items;
create policy business_catalog_items_read on public.business_catalog_items for select to anon, authenticated using (
  private.is_org_member(organization_id) or (is_active and (
    (item_type in ('service', 'menu') and private.touchcard_org_public_module(organization_id, 'service_catalog'))
    or (item_type = 'room' and private.touchcard_org_public_module(organization_id, 'room_catalog'))
  ))
);

drop policy if exists business_availability_read on public.business_availability_rules;
create policy business_availability_read on public.business_availability_rules for select to anon, authenticated using (
  private.is_org_member(organization_id) or (
    (private.touchcard_org_public_module(organization_id, 'bookings') or private.touchcard_org_public_module(organization_id, 'doctor_appointments'))
    and private.touchcard_org_public_module(organization_id, 'availability_calendar')
  )
);

drop policy if exists gym_membership_plans_read on public.gym_membership_plans;
create policy gym_membership_plans_read on public.gym_membership_plans for select to anon, authenticated using (
  private.is_org_member(organization_id) or (is_active and private.touchcard_org_public_module(organization_id, 'gym_registration'))
);

drop policy if exists school_programs_read on public.school_programs;
create policy school_programs_read on public.school_programs for select to anon, authenticated using (
  private.is_org_member(organization_id) or (is_active and private.touchcard_org_public_module(organization_id, 'school_registration'))
);

-- Demandes envoyées depuis la carte publique
drop policy if exists business_appointments_insert on public.business_appointments;
create policy business_appointments_insert on public.business_appointments for insert to anon, authenticated with check (
  private.has_org_role(organization_id, array['organization_admin'::app_role, 'manager'::app_role, 'super_admin'::app_role])
  or private.touchcard_public_module_enabled(organization_id, card_id, 'bookings')
  or private.touchcard_public_module_enabled(organization_id, card_id, 'doctor_appointments')
);

drop policy if exists gym_registrations_insert on public.gym_registrations;
create policy gym_registrations_insert on public.gym_registrations for insert to anon, authenticated with check (
  private.has_org_role(organization_id, array['organization_admin'::app_role, 'manager'::app_role, 'super_admin'::app_role])
  or private.touchcard_public_module_enabled(organization_id, card_id, 'gym_registration')
);

drop policy if exists school_enrollments_insert on public.school_enrollments;
create policy school_enrollments_insert on public.school_enrollments for insert to anon, authenticated with check (
  private.has_org_role(organization_id, array['organization_admin'::app_role, 'manager'::app_role, 'super_admin'::app_role])
  or private.touchcard_public_module_enabled(organization_id, card_id, 'school_registration')
);
