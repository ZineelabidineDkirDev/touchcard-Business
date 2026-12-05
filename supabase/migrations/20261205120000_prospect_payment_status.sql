-- Paiement WhatsApp des demandes clients (ordre maquette : demande → paiement → validation → activation)
alter table public.prospect_requests
  add column if not exists payment_status text not null default 'not_requested',
  add column if not exists payment_requested_at timestamptz,
  add column if not exists paid_at timestamptz;

alter table public.prospect_requests
  drop constraint if exists prospect_requests_payment_status_check;

alter table public.prospect_requests
  add constraint prospect_requests_payment_status_check
  check (payment_status = any (array['not_requested'::text, 'pending'::text, 'paid'::text]));

-- Les demandes déjà validées sont considérées comme payées.
update public.prospect_requests
  set payment_status = 'paid', paid_at = coalesce(paid_at, updated_at, created_at)
  where status in ('approved', 'in_production', 'completed') and payment_status <> 'paid';

create index if not exists prospect_requests_payment_status_idx on public.prospect_requests (payment_status);
