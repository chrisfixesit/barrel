-- read counts
-- How many reads each phone, and everyone together (device '*'), has used on a day.
-- This is what keeps the screenshot reader inside its daily limits.
create table public.read_counts (
  day    date    not null,
  device text    not null,
  reads  integer not null default 0 check (reads >= 0),
  primary key (day, device)
);

-- Row level security is on and there are no policies and no grants for anon or
-- authenticated: a browser holding the publishable key cannot read or change this
-- table. Only the app's own server, which calls as service_role, reaches it.
alter table public.read_counts enable row level security;
grant select, insert, update, delete on public.read_counts to service_role;

-- Count one read for a phone and for the day in a single statement, so two reads
-- arriving together cannot lose a count. Rows older than a week are cleared as it goes.
create function public.add_read(p_day date, p_device text) returns void
  language sql
  set search_path = ''
as $$
  delete from public.read_counts where day < p_day - 7;
  insert into public.read_counts (day, device, reads)
    values (p_day, p_device, 1), (p_day, '*', 1)
    on conflict (day, device) do update set reads = public.read_counts.reads + 1;
$$;

revoke execute on function public.add_read(date, text) from public, anon, authenticated;
grant execute on function public.add_read(date, text) to service_role;
