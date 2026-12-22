-- Безопасные правки для SPBD.
-- Игра ходит в базу с публичным ключом и сама пишет победы и поражения.
-- Чтение карточек и обновление wins/loses/viewers оставляем.

begin;

-- Справочники: игра только читает
alter table public.enabled_tables enable row level security;
drop policy if exists "public read enabled_tables" on public.enabled_tables;
create policy "public read enabled_tables"
  on public.enabled_tables for select
  to anon, authenticated
  using (true);

alter table public.meme_settings enable row level security;
drop policy if exists "public read meme_settings" on public.meme_settings;
create policy "public read meme_settings"
  on public.meme_settings for select
  to anon, authenticated
  using (true);

alter table public.popularity_settings enable row level security;
drop policy if exists "public read popularity_settings" on public.popularity_settings;
create policy "public read popularity_settings"
  on public.popularity_settings for select
  to anon, authenticated
  using (true);

alter table public.table_prefixes enable row level security;
drop policy if exists "public read table_prefixes" on public.table_prefixes;
create policy "public read table_prefixes"
  on public.table_prefixes for select
  to anon, authenticated
  using (true);

-- Статистика: игра только добавляет строки
alter table public.game_sessions enable row level security;
drop policy if exists "public insert game_sessions" on public.game_sessions;
create policy "public insert game_sessions"
  on public.game_sessions for insert
  to anon, authenticated
  with check (true);

alter table public.vote_activity enable row level security;
drop policy if exists "public insert vote_activity" on public.vote_activity;
create policy "public insert vote_activity"
  on public.vote_activity for insert
  to anon, authenticated
  with check (true);

-- Счёт игрока: игра читает, создаёт и обновляет строку
alter table public.player_sessions enable row level security;
drop policy if exists "public read player_sessions" on public.player_sessions;
drop policy if exists "public insert player_sessions" on public.player_sessions;
drop policy if exists "public update player_sessions" on public.player_sessions;
create policy "public read player_sessions"
  on public.player_sessions for select
  to anon, authenticated
  using (true);
create policy "public insert player_sessions"
  on public.player_sessions for insert
  to anon, authenticated
  with check (true);
create policy "public update player_sessions"
  on public.player_sessions for update
  to anon, authenticated
  using (true)
  with check (true);

-- Таблица админов больше не читается сайтом.
-- Проверка пароля остаётся внутри verify_admin_password.
alter table public.admins enable row level security;
drop policy if exists "Allow full access to admins table" on public.admins;

-- Карточки героев и мемов уже защищены RLS.
-- Политики чтения и обновления счёта оставляем, иначе голосование перестанет сохраняться.

-- TRUNCATE обходит RLS, публичным ролям он не нужен
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Фиксируем search_path у функций схемы public, тела не меняем
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as func
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute format('alter function %s set search_path = public, pg_temp', r.func);
  end loop;
end $$;

commit;
