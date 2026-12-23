-- =====================================================================
-- Preferência: a partir de que dia do mês o app já abre no mês seguinte.
-- 1 = sempre abre no mês atual (padrão). Ex.: 25 = do dia 25 em diante
-- abre no próximo mês. Vale por pessoa.
-- Rode no Supabase: SQL Editor › New query › Run
-- =====================================================================
alter table public.profiles add column if not exists month_start_day smallint not null default 1;
alter table public.profiles drop constraint if exists profiles_month_start_day_check;
alter table public.profiles add constraint profiles_month_start_day_check check (month_start_day between 1 and 31);
