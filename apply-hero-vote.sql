-- Атомарная запись голоса. Клиент больше не читает счёт и не пишет его обратно.
-- Победитель всегда выбранный герой, проигравший — второй. Обоим +1 просмотр.

begin;

create or replace function public.hero_vote_table_allowed(table_name text)
returns boolean
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select table_name ~ '^[A-Za-z_][A-Za-z0-9_]*$'
    and (
      table_name = 'Memes_Table'
      or exists (
        select 1
        from public.enabled_tables
        where enabled_tables.table_name = hero_vote_table_allowed.table_name
          and enabled_tables.enabled = true
          and enabled_tables.table_name <> 'Memes_Table'
      )
    );
$$;

create or replace function public.apply_hero_vote(
  winner_table text,
  winner_id text,
  loser_table text,
  loser_id text,
  vote_power numeric
) returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  winner_rows integer;
  loser_rows integer;
begin
  if vote_power is null or vote_power <= 0 or vote_power > 20 then
    return false;
  end if;

  if winner_id is null or loser_id is null then
    return false;
  end if;

  if winner_table = loser_table and winner_id = loser_id then
    return false;
  end if;

  if not public.hero_vote_table_allowed(winner_table)
     or not public.hero_vote_table_allowed(loser_table) then
    return false;
  end if;

  execute format(
    'update public.%I set wins = coalesce(wins, 0) + $1, viewers = coalesce(viewers, 0) + 1 where id::text = $2',
    winner_table
  ) using vote_power, winner_id;
  get diagnostics winner_rows = row_count;

  execute format(
    'update public.%I set loses = coalesce(loses, 0) + $1, viewers = coalesce(viewers, 0) + 1 where id::text = $2',
    loser_table
  ) using vote_power, loser_id;
  get diagnostics loser_rows = row_count;

  if winner_rows <> 1 or loser_rows <> 1 then
    raise exception 'vote target missing';
  end if;

  return true;
end;
$$;

revoke all on function public.hero_vote_table_allowed(text) from public;
revoke all on function public.apply_hero_vote(text, text, text, text, numeric) from public;
grant execute on function public.hero_vote_table_allowed(text) to anon, authenticated;
grant execute on function public.apply_hero_vote(text, text, text, text, numeric) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
