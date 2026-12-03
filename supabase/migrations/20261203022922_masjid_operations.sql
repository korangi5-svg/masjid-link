alter table public.events
  add column source_url text,
  add column registration_url text,
  add column registration_state text check (registration_state in ('ok', 'broken')),
  add column source_state text check (source_state in ('ok', 'broken')),
  add column time_zone text not null default 'America/Toronto',
  add column status text not null default 'scheduled' check (status in ('scheduled', 'canceled')),
  add column archived boolean not null default false;

create table public.masjid_official_updates (
  masjid_id text primary key,
  source_url text not null,
  verified_at timestamptz not null,
  address text,
  phone text,
  website text,
  hours text,
  jummah text,
  iqamah text
);
alter table public.masjid_official_updates enable row level security;
revoke all on public.masjid_official_updates from anon, authenticated;
grant select on public.masjid_official_updates to anon, authenticated;
grant select, insert, update on public.masjid_official_updates to service_role;
create policy "Official masjid details are public" on public.masjid_official_updates
  for select to anon, authenticated using (true);

create table public.masjid_operation_follows (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('event', 'masjid')),
  target text not null check (length(target) between 1 and 200),
  followed_at timestamptz not null default now(),
  primary key (user_id, kind, target)
);
alter table public.masjid_operation_follows enable row level security;
revoke all on public.masjid_operation_follows from anon, authenticated;
grant select, insert, delete on public.masjid_operation_follows to authenticated;
grant select on public.masjid_operation_follows to service_role;
create policy "Members manage their event and masjid follows" on public.masjid_operation_follows
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create index masjid_operation_follows_target_idx on public.masjid_operation_follows(kind, target);

create table public.masjid_operation_notices (
  user_id uuid not null references auth.users(id) on delete cascade,
  notice_key text not null,
  title text not null,
  body text not null,
  href text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, notice_key)
);
alter table public.masjid_operation_notices enable row level security;
revoke all on public.masjid_operation_notices from anon, authenticated;
grant select on public.masjid_operation_notices to authenticated;
grant select, insert, delete on public.masjid_operation_notices to service_role;
create policy "Members see their own masjid notices" on public.masjid_operation_notices
  for select to authenticated using ((select auth.uid()) = user_id);
create index masjid_operation_notices_recent_idx on public.masjid_operation_notices(user_id, created_at desc);

create function public.notify_masjid_event_change()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if old.source_url is null or new.source_url is null or new.archived or
    (old.status, old.date, old.start_time, old.end_time, old.location, old.title)
    is not distinct from (new.status, new.date, new.start_time, new.end_time, new.location, new.title)
  then return new;
  end if;

  insert into public.masjid_operation_notices(user_id, notice_key, title, body, href)
  select distinct f.user_id, 'change:' || new.id || ':' || txid_current(),
    case when new.status = 'canceled' then 'Event canceled' else 'Event updated' end,
    case when new.status = 'canceled' then new.title else
      new.title || ' · ' || new.date || ' at ' || new.start_time || ' · ' || new.location end,
    '/events/' || new.id
  from public.masjid_operation_follows f
  where (f.kind = 'event' and f.target = new.id) or (f.kind = 'masjid' and f.target = new.masjid_id)
  on conflict do nothing;
  return new;
end $$;
revoke all on function public.notify_masjid_event_change() from public, anon, authenticated;
grant execute on function public.notify_masjid_event_change() to service_role;
create trigger notify_masjid_event_change after update on public.events
  for each row execute function public.notify_masjid_event_change();

create function public.run_masjid_event_housekeeping()
returns void language plpgsql security invoker set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Toronto')::date;
begin
  update public.events set archived = true
    where not archived and source_url is not null and date < (now() at time zone time_zone)::date;

  insert into public.masjid_operation_notices(user_id, notice_key, title, body, href)
  select f.user_id, 'reminder:' || e.id || ':' || e.date,
    'Saved event tomorrow', e.title || ' · ' || e.start_time || ' · ' || e.location, '/events/' || e.id
  from public.masjid_operation_follows f join public.events e on f.target = e.id
  where f.kind = 'event' and not e.archived and e.status = 'scheduled'
    and e.date = (now() at time zone e.time_zone)::date + 1
  on conflict do nothing;

  insert into public.masjid_operation_notices(user_id, notice_key, title, body, href)
  select f.user_id, 'digest:' || f.target || ':' || (today - (extract(isodow from today)::int - 1)),
    'Your weekly masjid events', count(*) || ' upcoming events from a masjid you follow.', '/masjids/' || f.target
  from public.masjid_operation_follows f join public.events e on f.target = e.masjid_id
  where f.kind = 'masjid' and not e.archived and e.status = 'scheduled'
    and e.date between (now() at time zone e.time_zone)::date and (now() at time zone e.time_zone)::date + 6
  group by f.user_id, f.target
  on conflict do nothing;

  delete from public.masjid_operation_notices where created_at < now() - interval '90 days';
end $$;
revoke all on function public.run_masjid_event_housekeeping() from public, anon, authenticated;
grant execute on function public.run_masjid_event_housekeeping() to service_role;
