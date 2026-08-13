-- Run this file in Supabase Dashboard > SQL Editor.
-- Adds stock-receiving batches and the additional inventory device types.

alter type public.device_type add value if not exists 'indoor_cpe';
alter type public.device_type add value if not exists 'cat6_cable';

create type public.batch_status as enum ('open', 'closed');

create table public.stock_batches (
  id uuid primary key default gen_random_uuid(),
  batch_number text not null unique,
  received_on date not null default current_date,
  status public.batch_status not null default 'open',
  created_by uuid not null references public.profiles(id),
  closed_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.devices add column batch_id uuid references public.stock_batches(id);
create index devices_batch_id_idx on public.devices(batch_id);

alter table public.stock_batches enable row level security;
create policy "signed-in users read batches" on public.stock_batches
for select to authenticated using (true);
create policy "admins create batches" on public.stock_batches
for insert to authenticated with check (public.current_role() = 'admin' and created_by = auth.uid());
create policy "admins update batches" on public.stock_batches
for update to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
