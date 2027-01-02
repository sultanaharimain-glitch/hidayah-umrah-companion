-- Lovable Cloud version of the operational modules. User ids are Lovable Auth ids, stored as plain uuids
-- (no foreign keys to auth.users, which does not hold these users).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create or replace function private.is_team(_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','staff')) $$;

revoke all on function private.has_role(uuid, public.app_role) from public, anon;
revoke all on function private.is_team(uuid) from public, anon;
grant execute on function private.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function private.is_team(uuid) to authenticated, service_role;

-- Karin Hidayah Tour: operational modules (staging-first)
-- Trip operations, passenger manifests, location consent, baggage, flights and checklists.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  package_id uuid references public.packages(id) on delete set null,
  name text not null,
  departure_date date not null,
  return_date date,
  status text not null default 'draft' check (status in ('draft','active','completed','cancelled')),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (return_date is null or return_date >= departure_date)
);
create index trips_status_departure_idx on public.trips(status, departure_date);

create table public.trip_passengers (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  user_id uuid,
  full_name text not null,
  phone text,
  group_code text not null default 'A',
  passenger_no integer,
  seat_no text,
  created_at timestamptz not null default now(),
  unique (trip_id, passenger_no),
  unique (id, trip_id)
);
create index trip_passengers_trip_idx on public.trip_passengers(trip_id, group_code, full_name);
create index trip_passengers_user_idx on public.trip_passengers(user_id) where user_id is not null;
create index trip_passengers_booking_idx on public.trip_passengers(booking_id) where booking_id is not null;

create table public.trip_staff_assignments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('tour_leader','muthowif')),
  assigned_by uuid not null,
  created_at timestamptz not null default now(),
  unique (trip_id, user_id, role)
);
create index trip_staff_user_idx on public.trip_staff_assignments(user_id, trip_id);

create table public.meeting_points (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null,
  description text not null default '',
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  radius_m integer not null default 250 check (radius_m between 25 and 5000),
  is_active boolean not null default true,
  created_by uuid not null,
  created_at timestamptz not null default now()
);
create index meeting_points_trip_idx on public.meeting_points(trip_id, is_active);

create table public.location_shares (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  passenger_id uuid not null unique,
  user_id uuid not null,
  consented_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (revoked_at is null or revoked_at >= consented_at),
  foreign key (passenger_id, trip_id) references public.trip_passengers(id, trip_id) on delete cascade
);

-- Only the latest position is stored; no movement history is retained.
create table public.location_updates (
  passenger_id uuid primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null,
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  accuracy_m numeric(8,2),
  updated_at timestamptz not null default now(),
  check (accuracy_m is null or accuracy_m >= 0),
  foreign key (passenger_id, trip_id) references public.trip_passengers(id, trip_id) on delete cascade
);
create index location_updates_trip_updated_idx on public.location_updates(trip_id, updated_at desc);

create table public.luggage_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  passenger_id uuid not null,
  tag_code text not null,
  description text not null default '',
  status text not null default 'pending' check (status in ('pending','checked','loaded','received','lost','damaged')),
  notes text not null default '',
  scanned_by uuid,
  loaded_at timestamptz,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  unique (trip_id, tag_code),
  foreign key (passenger_id, trip_id) references public.trip_passengers(id, trip_id) on delete cascade
);
create index luggage_trip_status_idx on public.luggage_items(trip_id, status);
create index luggage_passenger_idx on public.luggage_items(passenger_id);

create table public.flight_segments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  direction text not null check (direction in ('outbound','return','transit')),
  airline text not null default '',
  flight_number text not null default '',
  origin text not null,
  destination text not null,
  departure_at timestamptz not null,
  arrival_at timestamptz,
  gate text,
  created_at timestamptz not null default now(),
  check (arrival_at is null or arrival_at >= departure_at),
  unique (id, trip_id)
);
create index flight_segments_trip_departure_idx on public.flight_segments(trip_id, departure_at);

create table public.boarding_records (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  flight_segment_id uuid not null references public.flight_segments(id) on delete cascade,
  passenger_id uuid not null,
  checkin_status text not null default 'pending' check (checkin_status in ('pending','checked_in','issue')),
  boarding_status text not null default 'pending' check (boarding_status in ('pending','boarded','no_show')),
  seat_no text,
  special_request text not null default '',
  checked_in_at timestamptz,
  boarded_at timestamptz,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique (flight_segment_id, passenger_id),
  foreign key (passenger_id, trip_id) references public.trip_passengers(id, trip_id) on delete cascade,
  foreign key (flight_segment_id, trip_id) references public.flight_segments(id, trip_id) on delete cascade
);
create index boarding_trip_status_idx on public.boarding_records(trip_id, boarding_status);

create table public.passenger_checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  passenger_id uuid not null,
  category text not null check (category in ('documents','baggage','health','boarding','other')),
  item_key text not null,
  label text not null,
  status text not null default 'pending' check (status in ('pending','done','waived')),
  checked_by uuid,
  checked_at timestamptz,
  notes text not null default '',
  unique (passenger_id, item_key),
  foreign key (passenger_id, trip_id) references public.trip_passengers(id, trip_id) on delete cascade
);
create index passenger_checklist_trip_idx on public.passenger_checklist_items(trip_id, category, status);

-- Private helpers are SECURITY DEFINER but live outside exposed schemas and only accept the current user's identity.
create or replace function private.can_operate_trip(_trip_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select private.is_team((select auth.uid()))
    or exists (
      select 1 from public.trip_staff_assignments a
      where a.trip_id = _trip_id
        and a.user_id = (select auth.uid())
        and a.role in ('tour_leader','muthowif')
    )
$$;

create or replace function private.can_view_trip(_trip_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select private.can_operate_trip(_trip_id)
    or exists (
      select 1 from public.trip_passengers p
      where p.trip_id = _trip_id and p.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.trip_passengers p
      join public.bookings b on b.id = p.booking_id
      where p.trip_id = _trip_id and b.agent_id = (select auth.uid())
    )
$$;

create or replace function private.can_view_passenger(_passenger_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trip_passengers p
    where p.id = _passenger_id
      and (
        private.can_operate_trip(p.trip_id)
        or p.user_id = (select auth.uid())
        or exists (
          select 1 from public.bookings b
          where b.id = p.booking_id and b.agent_id = (select auth.uid())
        )
      )
  )
$$;

revoke all on function private.can_operate_trip(uuid) from public, anon;
revoke all on function private.can_view_trip(uuid) from public, anon;
revoke all on function private.can_view_passenger(uuid) from public, anon;
grant execute on function private.can_operate_trip(uuid) to authenticated;
grant execute on function private.can_view_trip(uuid) to authenticated;
grant execute on function private.can_view_passenger(uuid) to authenticated;

alter table public.trips enable row level security;
alter table public.trip_passengers enable row level security;
alter table public.trip_staff_assignments enable row level security;
alter table public.meeting_points enable row level security;
alter table public.location_shares enable row level security;
alter table public.location_updates enable row level security;
alter table public.luggage_items enable row level security;
alter table public.flight_segments enable row level security;
alter table public.boarding_records enable row level security;
alter table public.passenger_checklist_items enable row level security;

grant select, insert, update, delete on public.trips to authenticated;
grant select, insert, update, delete on public.trip_passengers to authenticated;
grant select, insert, update, delete on public.trip_staff_assignments to authenticated;
grant select, insert, update, delete on public.meeting_points to authenticated;
grant select, insert, update on public.location_shares to authenticated;
grant select, insert, update on public.location_updates to authenticated;
grant select, insert, update, delete on public.luggage_items to authenticated;
grant select, insert, update, delete on public.flight_segments to authenticated;
grant select, insert, update, delete on public.boarding_records to authenticated;
grant select, insert, update, delete on public.passenger_checklist_items to authenticated;

create policy trips_read_assigned_or_related on public.trips
for select to authenticated using (private.can_view_trip(id));
create policy trips_insert_team on public.trips
for insert to authenticated with check (private.is_team((select auth.uid())) and created_by = (select auth.uid()));
create policy trips_update_team on public.trips
for update to authenticated using (private.is_team((select auth.uid()))) with check (private.is_team((select auth.uid())));
create policy trips_delete_team on public.trips
for delete to authenticated using (private.is_team((select auth.uid())));

create policy trip_passengers_read_related on public.trip_passengers
for select to authenticated using (private.can_view_passenger(id));
create policy trip_passengers_insert_operator on public.trip_passengers
for insert to authenticated with check (private.can_operate_trip(trip_id));
create policy trip_passengers_update_operator on public.trip_passengers
for update to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));
create policy trip_passengers_delete_operator on public.trip_passengers
for delete to authenticated using (private.can_operate_trip(trip_id));

create policy trip_staff_assignments_read_team_or_self on public.trip_staff_assignments
for select to authenticated using (private.is_team((select auth.uid())) or user_id = (select auth.uid()));
create policy trip_staff_assignments_manage_team on public.trip_staff_assignments
for all to authenticated using (private.is_team((select auth.uid()))) with check (private.is_team((select auth.uid())) and private.has_role(user_id, role::public.app_role));

create policy meeting_points_read_trip on public.meeting_points
for select to authenticated using (private.can_view_trip(trip_id));
create policy meeting_points_manage_operator on public.meeting_points
for all to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));

create policy location_shares_read_self_or_operator on public.location_shares
for select to authenticated using (user_id = (select auth.uid()) or private.can_operate_trip(trip_id));
create policy location_shares_insert_self on public.location_shares
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.trip_passengers p where p.id = location_shares.passenger_id and p.trip_id = location_shares.trip_id and p.user_id = (select auth.uid()))
);
create policy location_shares_update_self on public.location_shares
for update to authenticated using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.trip_passengers p where p.id = location_shares.passenger_id and p.trip_id = location_shares.trip_id and p.user_id = (select auth.uid()))
);

create or replace function private.clear_location_on_revoke()
returns trigger
language plpgsql security definer
set search_path = ''
as $func$
begin
  if old.revoked_at is null and new.revoked_at is not null then
    delete from public.location_updates where passenger_id = new.passenger_id;
  end if;
  return new;
end;
$func$;
revoke all on function private.clear_location_on_revoke() from public, anon, authenticated;
create trigger clear_location_after_consent_revoked
after update of revoked_at on public.location_shares
for each row execute function private.clear_location_on_revoke();

create policy location_updates_read_self_or_operator on public.location_updates
for select to authenticated using (
  (user_id = (select auth.uid()) and exists (
    select 1 from public.location_shares s where s.passenger_id = location_updates.passenger_id and s.user_id = (select auth.uid()) and s.revoked_at is null
  ))
  or (
    private.can_operate_trip(trip_id)
    and exists (select 1 from public.location_shares s where s.passenger_id = location_updates.passenger_id and s.revoked_at is null)
  )
);
create policy location_updates_insert_with_consent on public.location_updates
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.trip_passengers p
    join public.location_shares s on s.passenger_id = p.id
    where p.id = location_updates.passenger_id and p.trip_id = location_updates.trip_id and p.user_id = (select auth.uid())
      and s.user_id = (select auth.uid()) and s.revoked_at is null
  )
);
create policy location_updates_update_with_consent on public.location_updates
for update to authenticated using (
  user_id = (select auth.uid())
  and exists (select 1 from public.location_shares s where s.passenger_id = location_updates.passenger_id and s.user_id = (select auth.uid()) and s.revoked_at is null)
) with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.location_shares s where s.passenger_id = location_updates.passenger_id and s.user_id = (select auth.uid()) and s.revoked_at is null)
);

create policy luggage_read_related_passenger on public.luggage_items
for select to authenticated using (private.can_view_passenger(passenger_id));
create policy luggage_manage_operator on public.luggage_items
for all to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));

create policy flight_segments_read_trip on public.flight_segments
for select to authenticated using (private.can_view_trip(trip_id));
create policy flight_segments_manage_operator on public.flight_segments
for all to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));

create policy boarding_records_read_related_passenger on public.boarding_records
for select to authenticated using (private.can_view_passenger(passenger_id));
create policy boarding_records_manage_operator on public.boarding_records
for all to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));

create policy passenger_checklist_read_related_passenger on public.passenger_checklist_items
for select to authenticated using (private.can_view_passenger(passenger_id));
create policy passenger_checklist_manage_operator on public.passenger_checklist_items
for all to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));

comment on table public.location_shares is 'Explicit passenger consent for trip location sharing. Revoke by setting revoked_at.';
comment on table public.location_updates is 'Stores only the latest consented passenger location; no location history.';

-- Remove overlapping permissive SELECT policies and index operational foreign keys.
drop policy if exists trip_staff_assignments_manage_team on public.trip_staff_assignments;
create policy trip_staff_assignments_insert_team on public.trip_staff_assignments
for insert to authenticated
with check (private.is_team((select auth.uid())) and private.has_role(user_id, role::public.app_role));
create policy trip_staff_assignments_update_team on public.trip_staff_assignments
for update to authenticated
using (private.is_team((select auth.uid())))
with check (private.is_team((select auth.uid())) and private.has_role(user_id, role::public.app_role));
create policy trip_staff_assignments_delete_team on public.trip_staff_assignments
for delete to authenticated using (private.is_team((select auth.uid())));

drop policy if exists meeting_points_manage_operator on public.meeting_points;
create policy meeting_points_insert_operator on public.meeting_points
for insert to authenticated with check (private.can_operate_trip(trip_id));
create policy meeting_points_update_operator on public.meeting_points
for update to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));
create policy meeting_points_delete_operator on public.meeting_points
for delete to authenticated using (private.can_operate_trip(trip_id));

drop policy if exists luggage_manage_operator on public.luggage_items;
create policy luggage_insert_operator on public.luggage_items
for insert to authenticated with check (private.can_operate_trip(trip_id));
create policy luggage_update_operator on public.luggage_items
for update to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));
create policy luggage_delete_operator on public.luggage_items
for delete to authenticated using (private.can_operate_trip(trip_id));

drop policy if exists flight_segments_manage_operator on public.flight_segments;
create policy flight_segments_insert_operator on public.flight_segments
for insert to authenticated with check (private.can_operate_trip(trip_id));
create policy flight_segments_update_operator on public.flight_segments
for update to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));
create policy flight_segments_delete_operator on public.flight_segments
for delete to authenticated using (private.can_operate_trip(trip_id));

drop policy if exists boarding_records_manage_operator on public.boarding_records;
create policy boarding_records_insert_operator on public.boarding_records
for insert to authenticated with check (private.can_operate_trip(trip_id));
create policy boarding_records_update_operator on public.boarding_records
for update to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));
create policy boarding_records_delete_operator on public.boarding_records
for delete to authenticated using (private.can_operate_trip(trip_id));

drop policy if exists passenger_checklist_manage_operator on public.passenger_checklist_items;
create policy passenger_checklist_insert_operator on public.passenger_checklist_items
for insert to authenticated with check (private.can_operate_trip(trip_id));
create policy passenger_checklist_update_operator on public.passenger_checklist_items
for update to authenticated using (private.can_operate_trip(trip_id)) with check (private.can_operate_trip(trip_id));
create policy passenger_checklist_delete_operator on public.passenger_checklist_items
for delete to authenticated using (private.can_operate_trip(trip_id));

create index if not exists trips_created_by_idx on public.trips(created_by);
create index if not exists trips_package_id_idx on public.trips(package_id);
create index if not exists trip_staff_assigned_by_idx on public.trip_staff_assignments(assigned_by);
create index if not exists meeting_points_created_by_idx on public.meeting_points(created_by);
create index if not exists location_shares_passenger_trip_idx on public.location_shares(passenger_id, trip_id);
create index if not exists location_shares_trip_idx on public.location_shares(trip_id);
create index if not exists location_shares_user_idx on public.location_shares(user_id);
create index if not exists location_updates_passenger_trip_idx on public.location_updates(passenger_id, trip_id);
create index if not exists location_updates_user_idx on public.location_updates(user_id);
create index if not exists luggage_passenger_trip_idx on public.luggage_items(passenger_id, trip_id);
create index if not exists luggage_scanned_by_idx on public.luggage_items(scanned_by);
create index if not exists boarding_flight_trip_idx on public.boarding_records(flight_segment_id, trip_id);
create index if not exists boarding_passenger_trip_idx on public.boarding_records(passenger_id, trip_id);
create index if not exists boarding_updated_by_idx on public.boarding_records(updated_by);
create index if not exists checklist_passenger_trip_idx on public.passenger_checklist_items(passenger_id, trip_id);
create index if not exists checklist_checked_by_idx on public.passenger_checklist_items(checked_by);
