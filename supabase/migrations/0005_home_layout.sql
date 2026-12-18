-- =====================================================================
-- Tela "Hoje" personalizável: guarda quais blocos cada pessoa quer ver
-- e em que ordem. Rode no Supabase: SQL Editor › New query › Run
-- =====================================================================
alter table public.profiles add column if not exists home_layout jsonb;
-- Formato: [{"id":"sobra","on":true}, {"id":"metas","on":false}, ...]
alter table public.profiles drop constraint if exists profiles_home_layout_check;
alter table public.profiles add constraint profiles_home_layout_check
  check (home_layout is null or (jsonb_typeof(home_layout) = 'array' and jsonb_array_length(home_layout) <= 30));
