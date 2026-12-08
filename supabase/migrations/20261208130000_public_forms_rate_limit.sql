-- Anti-spam des formulaires de la carte publique (réservation, rendez-vous santé, location,
-- inscription salle de sport, inscription formation, demandes de commande / devis).
-- Pour les visiteurs non connectés uniquement :
--   - 3 demandes maximum par heure avec le même numéro sur une même carte ;
--   - 40 demandes maximum par heure sur une même carte.
-- Les saisies faites depuis le tableau de bord (utilisateur connecté) ne sont pas limitées.

create or replace function private.touchcard_public_insert_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  contact_column text := tg_argv[0];
  contact text := lower(regexp_replace(coalesce(to_jsonb(new) ->> contact_column, ''), '[^0-9a-zA-Z@.+]', '', 'g'));
  same_contact integer;
  total integer;
begin
  if coalesce(auth.role(), 'anon') <> 'anon' then
    return new;
  end if;

  execute format(
    'select count(*) filter (where lower(regexp_replace(coalesce(to_jsonb(t) ->> %L, ''''), ''[^0-9a-zA-Z@.+]'', '''', ''g'')) = $2),
            count(*)
       from public.%I t
      where t.card_id = $1 and t.created_at > now() - interval ''1 hour''',
    contact_column, tg_table_name)
  into same_contact, total
  using new.card_id, contact;

  if contact <> '' and same_contact >= 3 then
    raise exception 'Vous avez déjà envoyé plusieurs demandes. Réessayez dans une heure ou contactez directement l''établissement.' using errcode = 'P0001';
  end if;
  if total >= 40 then
    raise exception 'Trop de demandes reçues pour le moment. Réessayez un peu plus tard.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

do $$
declare
  item record;
begin
  for item in select * from (values
    ('business_appointments', 'customer_phone'),
    ('healthcare_appointments', 'patient_phone'),
    ('rental_bookings', 'customer_phone'),
    ('gym_registrations', 'phone'),
    ('school_enrollments', 'guardian_phone'),
    ('workspace_requests', 'customer_phone')
  ) as t(table_name, contact_column)
  loop
    if to_regclass('public.' || item.table_name) is not null then
      execute format('drop trigger if exists touchcard_public_insert_guard on public.%I', item.table_name);
      execute format('create trigger touchcard_public_insert_guard before insert on public.%I for each row execute function private.touchcard_public_insert_guard(%L)', item.table_name, item.contact_column);
      execute format('create index if not exists %I on public.%I (card_id, created_at desc)', item.table_name || '_card_created_idx', item.table_name);
    end if;
  end loop;
end;
$$;
