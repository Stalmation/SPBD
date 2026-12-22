-- Настройки цвета фона. Игра только читает.
-- Менять цвет может администратор через save_theme_settings.

begin;

create table if not exists public.theme_settings (
  setting_key text primary key,
  setting_value text not null,
  description text
);

insert into public.theme_settings (setting_key, setting_value, description) values
  ('theme_mode', 'auto', 'auto — цвет по времени года, manual — цвет из админки'),
  ('theme_bg_1', '#ff8f00', 'Верхний цвет фона для ручного режима'),
  ('theme_bg_2', '#ff5f00', 'Нижний цвет фона для ручного режима')
on conflict (setting_key) do nothing;

alter table public.theme_settings enable row level security;
drop policy if exists "public read theme_settings" on public.theme_settings;
create policy "public read theme_settings"
  on public.theme_settings for select
  to anon, authenticated
  using (true);

revoke all on table public.theme_settings from anon, authenticated;
grant select on table public.theme_settings to anon, authenticated;

create or replace function public.save_theme_settings(
  username_input text,
  password_input text,
  mode_input text,
  bg1_input text,
  bg2_input text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.verify_admin_password(username_input, password_input) then
    return false;
  end if;

  if mode_input not in ('auto', 'manual') then
    return false;
  end if;

  if bg1_input !~ '^#[0-9A-Fa-f]{6}$' or bg2_input !~ '^#[0-9A-Fa-f]{6}$' then
    return false;
  end if;

  insert into public.theme_settings (setting_key, setting_value, description) values
    ('theme_mode', mode_input, 'auto — цвет по времени года, manual — цвет из админки'),
    ('theme_bg_1', bg1_input, 'Верхний цвет фона для ручного режима'),
    ('theme_bg_2', bg2_input, 'Нижний цвет фона для ручного режима')
  on conflict (setting_key) do update
    set setting_value = excluded.setting_value;

  return true;
end;
$$;

revoke all on function public.save_theme_settings(text, text, text, text, text) from public;
grant execute on function public.save_theme_settings(text, text, text, text, text) to anon, authenticated;

commit;
