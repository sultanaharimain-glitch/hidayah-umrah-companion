create type public.app_role as enum ('admin','staff','agent','tour_leader','muthowif');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_team(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','staff'))
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_team(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_team(uuid) to authenticated, service_role;

grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
create policy "roles read own or admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "roles admin insert" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "roles admin delete" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text,
  phone text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
create policy "profiles read own or team" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_team((select auth.uid()))));
create policy "profiles insert own" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "profiles update own" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tier text not null default 'Reguler',
  summary text not null default '',
  price_idr bigint not null,
  duration_days int not null,
  departure_date date not null,
  airline text not null default '',
  hotel_makkah text not null default '',
  hotel_madinah text not null default '',
  seats_left int not null default 0,
  highlights text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.packages enable row level security;
grant select on public.packages to anon;
grant select, insert, update, delete on public.packages to authenticated;
grant all on public.packages to service_role;
create policy "packages public read" on public.packages for select to anon using (is_active);
create policy "packages read" on public.packages for select to authenticated
  using (is_active or (select public.is_team((select auth.uid()))));
create policy "packages team insert" on public.packages for insert to authenticated
  with check ((select public.is_team((select auth.uid()))));
create policy "packages team update" on public.packages for update to authenticated
  using ((select public.is_team((select auth.uid())))) with check ((select public.is_team((select auth.uid()))));
create policy "packages team delete" on public.packages for delete to authenticated
  using ((select public.is_team((select auth.uid()))));

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  package_id uuid not null references public.packages(id),
  pax int not null default 1,
  contact_name text not null,
  contact_phone text not null,
  note text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_status_check check (status in ('pending','confirmed','departed','completed','cancelled')),
  constraint bookings_pax_check check (pax between 1 and 50)
);
create index bookings_user_idx on public.bookings (user_id, created_at desc);
create index bookings_package_idx on public.bookings (package_id);
create index bookings_status_idx on public.bookings (status, created_at desc);
alter table public.bookings enable row level security;
grant select, insert, update on public.bookings to authenticated;
grant all on public.bookings to service_role;
create policy "bookings read own or team" on public.bookings for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_team((select auth.uid()))));
create policy "bookings insert own pending" on public.bookings for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "bookings team update" on public.bookings for update to authenticated
  using ((select public.is_team((select auth.uid())))) with check ((select public.is_team((select auth.uid()))));

create table public.agent_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid(),
  full_name text not null,
  phone text not null,
  city text not null,
  role_wanted text not null default 'agent',
  experience text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint agent_app_status_check check (status in ('pending','approved','rejected')),
  constraint agent_app_role_check check (role_wanted in ('agent','tour_leader','muthowif'))
);
create index agent_app_status_idx on public.agent_applications (status, created_at desc);
alter table public.agent_applications enable row level security;
grant select, insert, update on public.agent_applications to authenticated;
grant all on public.agent_applications to service_role;
create policy "agent apps read own or admin" on public.agent_applications for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "agent apps insert own pending" on public.agent_applications for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "agent apps admin update" on public.agent_applications for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
grant select, insert, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
create policy "notifications read own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notifications team insert" on public.notifications for insert to authenticated
  with check ((select public.is_team((select auth.uid()))));
create policy "notifications update own" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

insert into public.user_roles (user_id, role) values ('5009ed32-4d02-4433-803e-2792bf8cac31','admin');

insert into public.packages (name, tier, summary, price_idr, duration_days, departure_date, airline, hotel_makkah, hotel_madinah, seats_left, highlights) values
('Umrah Reguler 9 Hari','Reguler','Ibadah esensial dengan bimbingan muthawwif senior dan hotel dekat Masjidil Haram.',29900000,9,(current_date + 45),'Saudia · langsung Jeddah','Hotel bintang 4 · 350 m dari Haram','Hotel bintang 4 · 200 m dari Nabawi',18,array['Visa & asuransi','Manasik 3 kali','Ziarah Makkah & Madinah','Makan 3 kali sehari']),
('Umrah Plus Turki 12 Hari','Plus','Umrah lengkap dilanjutkan ziarah Istanbul dan Bursa.',39900000,12,(current_date + 75),'Turkish Airlines','Hotel bintang 5 · 150 m dari Haram','Hotel bintang 4 · 150 m dari Nabawi',11,array['City tour Istanbul & Bursa','Visa & asuransi','Muthawwif berbahasa Indonesia','Perlengkapan umrah']),
('Umrah Premium 10 Hari','Premium','Hotel pelataran Haram, penerbangan langsung Garuda Indonesia, rombongan kecil.',48500000,10,(current_date + 110),'Garuda Indonesia · langsung Madinah','Hotel bintang 5 · pelataran Haram','Hotel bintang 5 · pelataran Nabawi',6,array['Rombongan maksimal 25 jamaah','Kereta cepat Haramain','Handling bandara VIP','Air zamzam 5 liter']);