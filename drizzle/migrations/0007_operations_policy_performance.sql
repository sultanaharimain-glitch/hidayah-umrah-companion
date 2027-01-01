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
