-- StockFlow: run this entire file once in Supabase Dashboard > SQL Editor.
-- It creates the inventory database, audit trail, roles, and access rules.

create type public.app_role as enum ('admin', 'distributor', 'engineer');
create type public.device_status as enum ('in_stock', 'assigned', 'installed', 'faulty', 'returned', 'repair');
create type public.device_type as enum ('outdoor_cpe', 'wifi_router', 'iptv_box');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.app_role not null default 'engineer',
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  device_type public.device_type not null,
  serial_number text not null unique,
  mac_address text not null unique,
  status public.device_status not null default 'in_stock',
  current_holder_id uuid references public.profiles(id),
  customer_name text,
  installation_address text,
  installed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.device_events (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  event_type public.device_status not null,
  actor_id uuid references public.profiles(id),
  from_holder_id uuid references public.profiles(id),
  to_holder_id uuid references public.profiles(id),
  notes text,
  created_at timestamptz not null default now()
);

create table public.fault_reports (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  reported_by uuid references public.profiles(id),
  reason text not null,
  photo_path text,
  replacement_device_id uuid references public.devices(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index devices_status_idx on public.devices(status);
create index devices_holder_idx on public.devices(current_holder_id);
create index device_events_device_idx on public.device_events(device_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger devices_set_updated_at before update on public.devices
for each row execute procedure public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email));
  return new;
end;
$$;
create trigger auth_user_profile after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

create or replace function public.current_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

alter table public.profiles enable row level security;
alter table public.devices enable row level security;
alter table public.device_events enable row level security;
alter table public.fault_reports enable row level security;

create policy "profiles readable by signed-in users" on public.profiles
for select to authenticated using (true);
create policy "users update their own profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "admins manage profiles" on public.profiles
for all to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy "signed-in users read devices" on public.devices
for select to authenticated using (true);
create policy "admins add devices" on public.devices
for insert to authenticated with check (public.current_role() = 'admin');
create policy "admins manage devices" on public.devices
for update to authenticated using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
create policy "holders update assigned devices" on public.devices
for update to authenticated using (current_holder_id = auth.uid()) with check (public.current_role() in ('distributor', 'engineer'));

create policy "signed-in users read history" on public.device_events
for select to authenticated using (true);
create policy "signed-in users add history" on public.device_events
for insert to authenticated with check (actor_id = auth.uid());
create policy "signed-in users read faults" on public.fault_reports
for select to authenticated using (true);
create policy "signed-in users add faults" on public.fault_reports
for insert to authenticated with check (reported_by = auth.uid());

-- After creating your own account in Authentication > Users, run this once:
-- update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';
