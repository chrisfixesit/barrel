-- take read atomically
-- Decide whether a read is allowed and count it in one step. Before this, the app
-- checked the counts and then added to them in separate calls, so reads arriving
-- together could all pass the check before any was counted.
drop function public.add_read(date, text);

-- Returns 'ok', 'device-cap' or 'daily-cap'. A refused read is not counted.
-- p_address is a hash of the visitor's network address (or null when it is not known),
-- stored in the same table under a key no phone id can have.
create function public.take_read(
  p_day date,
  p_device text,
  p_address text,
  p_device_cap integer,
  p_address_cap integer,
  p_daily_cap integer
) returns text
  language plpgsql
  set search_path = ''
as $$
declare
  v_total integer;
  v_used integer;
begin
  delete from public.read_counts where day < p_day - 7;

  -- Every read locks the day's row first, so reads are decided one at a time.
  insert into public.read_counts (day, device, reads) values (p_day, '*', 0)
    on conflict (day, device) do nothing;
  select reads into v_total from public.read_counts
    where day = p_day and device = '*' for update;
  if v_total >= p_daily_cap then return 'daily-cap'; end if;

  select reads into v_used from public.read_counts where day = p_day and device = p_device;
  if coalesce(v_used, 0) >= p_device_cap then return 'device-cap'; end if;

  if p_address is not null then
    select reads into v_used from public.read_counts where day = p_day and device = p_address;
    if coalesce(v_used, 0) >= p_address_cap then return 'device-cap'; end if;
  end if;

  insert into public.read_counts (day, device, reads)
    select p_day, k, 1 from unnest(array['*', p_device, p_address]) as k where k is not null
    on conflict (day, device) do update set reads = public.read_counts.reads + 1;
  return 'ok';
end;
$$;

revoke execute on function public.take_read(date, text, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.take_read(date, text, text, integer, integer, integer) to service_role;
