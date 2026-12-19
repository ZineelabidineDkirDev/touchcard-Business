-- Carte Personnalisée : fichiers de design envoyés par le client (recto / verso, PDF ou image, 10 Mo max.).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prospect-designs', 'prospect-designs', true, 10485760,
  array['application/pdf','image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf','image/png','image/jpeg','image/webp','image/svg+xml'];

-- Dépôt anonyme uniquement dans un dossier <uuid de la demande>/ et sous les noms recto.* / verso.*
drop policy if exists prospect_designs_public_insert on storage.objects;
create policy prospect_designs_public_insert on storage.objects
for insert to anon, authenticated
with check (
  bucket_id = 'prospect-designs'
  and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  and storage.filename(name) ~ '^(recto|verso)\.(pdf|png|jpe?g|webp|svg)$'
);

drop policy if exists prospect_designs_admin_read on storage.objects;
create policy prospect_designs_admin_read on storage.objects
for select to authenticated
using (
  bucket_id = 'prospect-designs'
  and exists (
    select 1 from public.organization_members m
    where m.user_id = (select auth.uid())
      and m.role = 'super_admin'::public.app_role
  )
);
