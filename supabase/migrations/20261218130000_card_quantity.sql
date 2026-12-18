-- Nombre de cartes commandées dans une demande « Devenir client » (1 à 10).
-- Montant : prix du modèle + 29 DH par carte supplémentaire (voir EXTRA_CARD_PRICE).
alter table public.prospect_requests
  add column if not exists quantity integer not null default 1;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'prospect_requests_quantity_check') then
    alter table public.prospect_requests
      add constraint prospect_requests_quantity_check check (quantity between 1 and 10);
  end if;
end $$;

notify pgrst, 'reload schema';
