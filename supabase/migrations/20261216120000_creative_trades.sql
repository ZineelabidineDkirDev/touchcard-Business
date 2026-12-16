-- Métiers créatifs : portfolio (projets) des photographes, musique (titres, albums) et billetterie
-- (événements) des musiciens, réservation par créneaux (coiffure, beauté…).
-- Additif uniquement : aucune donnée existante n'est modifiée ni supprimée.

-- 1. Nouveaux types d'éléments dans le catalogue métier.
--    project : projet de portfolio (couverture + photos dans metadata.images)
--    track   : titre ou album (lien d'écoute dans metadata.url, prix > 0 = album à acheter)
--    event   : concert / événement (metadata.starts_at, metadata.venue ; capacity = nombre de billets)
alter table public.business_catalog_items drop constraint if exists business_catalog_items_item_type_check;
alter table public.business_catalog_items add constraint business_catalog_items_item_type_check
  check (item_type in ('service', 'menu', 'room', 'project', 'track', 'event'));

-- 2. Lecture publique (carte QR / NFC) : projets avec le module « gallery », musique et billets avec « music ».
drop policy if exists business_catalog_items_read on public.business_catalog_items;
create policy business_catalog_items_read on public.business_catalog_items for select to anon, authenticated using (
  private.is_org_member(organization_id) or (is_active and (
    (item_type in ('service', 'menu') and private.touchcard_org_public_module(organization_id, 'service_catalog'))
    or (item_type = 'room' and private.touchcard_org_public_module(organization_id, 'room_catalog'))
    or (item_type = 'project' and private.touchcard_org_public_module(organization_id, 'gallery'))
    or (item_type in ('track', 'event') and private.touchcard_org_public_module(organization_id, 'music'))
  ))
);

-- 3. Créneaux déjà demandés pour une carte publiée : uniquement l'heure et le nombre,
--    jamais le nom ni le téléphone des clients.
create or replace function public.touchcard_public_booked_slots(p_slug text, p_from timestamptz, p_to timestamptz)
returns table (slot timestamptz, taken integer)
language sql stable security definer set search_path = ''
as $$
  select r.requested_at, count(*)::integer
  from public.workspace_requests r
  join public.cards c on c.id = r.card_id
  where c.slug = p_slug and c.is_published = true
    and r.request_type = 'booking'
    and r.status in ('pending', 'confirmed', 'in_progress')
    and r.requested_at >= p_from
    and r.requested_at < least(p_to, p_from + interval '62 days')
  group by r.requested_at;
$$;
revoke all on function public.touchcard_public_booked_slots(text, timestamptz, timestamptz) from public;
grant execute on function public.touchcard_public_booked_slots(text, timestamptz, timestamptz) to anon, authenticated;

-- 4. Billets déjà vendus par événement (nombre seulement).
create or replace function public.touchcard_public_tickets_sold(p_slug text)
returns table (item_id uuid, sold integer)
language sql stable security definer set search_path = ''
as $$
  select b.id, coalesce(sum((i->>'quantity')::integer), 0)::integer
  from public.cards c
  join public.business_catalog_items b on b.organization_id = c.organization_id and b.item_type = 'event'
  join public.workspace_requests r on r.card_id = c.id and r.request_type = 'order' and r.status not in ('cancelled', 'rejected')
  cross join lateral jsonb_array_elements(r.items) i
  where c.slug = p_slug and c.is_published = true and i->>'product_id' = b.id::text
  group by b.id;
$$;
revoke all on function public.touchcard_public_tickets_sold(text) from public;
grant execute on function public.touchcard_public_tickets_sold(text) to anon, authenticated;
