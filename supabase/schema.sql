-- ═══════════════════════════════════════════════════════════════
-- База сайта Апельсин Kids для Supabase.
--
-- Как применить: Supabase → SQL Editor → New query → вставить весь
-- файл → Run. Скрипт можно запускать повторно: он ничего не удаляет.
--
-- Кто что может:
--   посетитель сайта — только читать каталог, настройки и занятое время
--                      (без заметок сотрудников);
--   сотрудник        — менять всё. Сотрудник — это пользователь, который
--                      вошёл по email и паролю И чей email есть в таблице staff.
-- ═══════════════════════════════════════════════════════════════

-- ───────── Сотрудники ─────────

create table if not exists public.staff (
  email text primary key,
  added_at timestamptz not null default now()
);
alter table public.staff enable row level security;
-- Политик нет: таблицу видно только в панели Supabase.

-- Проверка «вошедший пользователь — сотрудник».
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff
    where lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

-- ───────── Каталог ─────────

create table if not exists public.sections (
  id text primary key,
  position integer not null default 0,
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.items (
  id text primary key,
  section_id text not null references public.sections (id) on delete cascade,
  position integer not null default 0,
  data jsonb not null default '{}'::jsonb
);
create index if not exists items_section_idx on public.items (section_id);

create table if not exists public.settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb
);

-- ───────── Календарь ─────────

create table if not exists public.busy_slots (
  id text primary key,
  day date not null,
  time_from text not null default '',
  time_to text not null default '',
  all_day boolean not null default false,
  city text not null default '',
  -- заметка для сотрудников; посетителям этот столбец недоступен (см. ниже)
  note text not null default ''
);
create index if not exists busy_slots_day_idx on public.busy_slots (day);

-- ───────── Права ─────────

alter table public.sections enable row level security;
alter table public.items enable row level security;
alter table public.settings enable row level security;
alter table public.busy_slots enable row level security;

grant select on public.sections, public.items, public.settings to anon, authenticated;
grant insert, update, delete on public.sections, public.items, public.settings, public.busy_slots to authenticated;

-- Посетитель читает из календаря всё, кроме заметки.
revoke select on public.busy_slots from anon;
grant select (id, day, time_from, time_to, all_day, city) on public.busy_slots to anon;
grant select on public.busy_slots to authenticated;

drop policy if exists "read sections" on public.sections;
drop policy if exists "staff insert sections" on public.sections;
drop policy if exists "staff update sections" on public.sections;
drop policy if exists "staff delete sections" on public.sections;
create policy "read sections" on public.sections for select using (true);
create policy "staff insert sections" on public.sections for insert to authenticated with check ((select public.is_staff()));
create policy "staff update sections" on public.sections for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete sections" on public.sections for delete to authenticated using ((select public.is_staff()));

drop policy if exists "read items" on public.items;
drop policy if exists "staff insert items" on public.items;
drop policy if exists "staff update items" on public.items;
drop policy if exists "staff delete items" on public.items;
create policy "read items" on public.items for select using (true);
create policy "staff insert items" on public.items for insert to authenticated with check ((select public.is_staff()));
create policy "staff update items" on public.items for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete items" on public.items for delete to authenticated using ((select public.is_staff()));

drop policy if exists "read settings" on public.settings;
drop policy if exists "staff insert settings" on public.settings;
drop policy if exists "staff update settings" on public.settings;
drop policy if exists "staff delete settings" on public.settings;
create policy "read settings" on public.settings for select using (true);
create policy "staff insert settings" on public.settings for insert to authenticated with check ((select public.is_staff()));
create policy "staff update settings" on public.settings for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete settings" on public.settings for delete to authenticated using ((select public.is_staff()));

drop policy if exists "read busy slots" on public.busy_slots;
drop policy if exists "staff insert busy slots" on public.busy_slots;
drop policy if exists "staff update busy slots" on public.busy_slots;
drop policy if exists "staff delete busy slots" on public.busy_slots;
create policy "read busy slots" on public.busy_slots for select using (true);
create policy "staff insert busy slots" on public.busy_slots for insert to authenticated with check ((select public.is_staff()));
create policy "staff update busy slots" on public.busy_slots for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete busy slots" on public.busy_slots for delete to authenticated using ((select public.is_staff()));

-- ───────── Фото ─────────

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do update set public = true;

drop policy if exists "read photos" on storage.objects;
drop policy if exists "staff upload photos" on storage.objects;
drop policy if exists "staff update photos" on storage.objects;
drop policy if exists "staff delete photos" on storage.objects;
create policy "read photos" on storage.objects for select using (bucket_id = 'photos');
create policy "staff upload photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select public.is_staff()));
create policy "staff update photos" on storage.objects for update to authenticated using (bucket_id = 'photos' and (select public.is_staff()));
create policy "staff delete photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select public.is_staff()));

-- ───────── Первый сотрудник ─────────
-- Замените адрес на свой и запустите эту строку отдельно:
--
--   insert into public.staff (email) values ('вы@example.com') on conflict do nothing;
