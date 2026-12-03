-- PashuPramaan passports table for a new Supabase project.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run twice.
--
-- Backend (FastAPI) writes with the service_role key (bypasses RLS).
-- The public verifier reads with the anon key (SELECT only).

do $$ begin
  create type passport_status as enum ('VALID', 'EXPIRED', 'REVOKED');
exception when duplicate_object then null;
end $$;

create table if not exists public.passports (
  id             text primary key,               -- PP-2026-XXXXXXXX
  status         passport_status not null default 'REVOKED',
  product_type   text not null,                  -- Milk | Meat | Eggs
  quantity       text,
  farm_name      text,
  animal_id      text,
  issue_date     date not null default current_date,
  expiry_date    date,
  health_ledger  jsonb not null default '[]'::jsonb,
  lab_results    jsonb not null default '{}'::jsonb,
  vet_signatures jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

create index if not exists passports_animal_issue_idx
  on public.passports (animal_id, issue_date desc);

alter table public.passports enable row level security;

drop policy if exists "Public can read passports" on public.passports;
create policy "Public can read passports"
  on public.passports for select
  to anon, authenticated
  using (true);
