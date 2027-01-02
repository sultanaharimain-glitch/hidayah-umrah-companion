-- The content of this migration cannot be applied: it is written for Supabase Auth (a trigger and backfill on auth.users),
-- while this project signs people in with Lovable Auth on Lovable Cloud, whose users are not in auth.users.
-- The private role helpers it introduced are created by the next migration instead.
-- create schema if not exists private;
-- revoke all on schema private from public, anon;
-- grant usage on schema private to authenticated;

-- do $$
-- begin
--   if to_regprocedure('public.has_role(uuid,public.app_role)') is not null then
--     alter function public.has_role(uuid, public.app_role) set schema private;
--   end if;
--   if to_regprocedure('public.is_team(uuid)') is not null then
--     alter function public.is_team(uuid) set schema private;
--   end if;
-- end;
-- $$;

-- grant execute on function private.has_role(uuid, public.app_role) to authenticated, service_role;
-- grant execute on function private.is_team(uuid) to authenticated, service_role;

-- create or replace function private.handle_new_auth_user()
-- returns trigger
-- language plpgsql
-- security definer
-- set search_path = ''
-- as $$
-- begin
--   insert into public.profiles (user_id, full_name)
--   values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
--   on conflict (user_id) do nothing;

--   insert into public.user_roles (user_id, role)
--   values (new.id, 'jamaah'::public.app_role)
--   on conflict (user_id, role) do nothing;

--   return new;
-- end;
-- $$;

-- revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

-- drop trigger if exists on_auth_user_created on auth.users;
-- create trigger on_auth_user_created
-- after insert on auth.users
-- for each row execute function private.handle_new_auth_user();

-- insert into public.profiles (user_id, full_name)
-- select id, nullif(raw_user_meta_data ->> 'full_name', '')
-- from auth.users
-- on conflict (user_id) do nothing;
