-- Run this once in Supabase Dashboard > SQL Editor.
-- Tracks when an Admin assigns stock and when a Distributor confirms receipt.

alter table public.devices
  add column if not exists assigned_at timestamptz,
  add column if not exists distributor_received_at timestamptz;

create index if not exists devices_distributor_received_idx
  on public.devices(current_holder_id, distributor_received_at);
