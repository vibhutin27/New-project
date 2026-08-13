-- Run this once in Supabase Dashboard > SQL Editor.
-- Restricts stock visibility to Admins and the current assigned holder.

drop policy if exists "signed-in users read devices" on public.devices;
create policy "users read only their assigned devices" on public.devices
for select to authenticated using (
  public.current_role() = 'admin' or current_holder_id = auth.uid()
);

drop policy if exists "signed-in users read history" on public.device_events;
create policy "users read history for their assigned devices" on public.device_events
for select to authenticated using (
  public.current_role() = 'admin' or exists (
    select 1 from public.devices
    where devices.id = device_events.device_id
      and devices.current_holder_id = auth.uid()
  )
);

drop policy if exists "signed-in users read faults" on public.fault_reports;
create policy "users read faults for their assigned devices" on public.fault_reports
for select to authenticated using (
  public.current_role() = 'admin' or exists (
    select 1 from public.devices
    where devices.id = fault_reports.device_id
      and devices.current_holder_id = auth.uid()
  )
);
