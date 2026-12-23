-- =====================================================================
-- Páginas editáveis: guarda, para cada página, a ordem dos blocos,
-- quais aparecem e a largura de cada um no computador.
-- Rode no Supabase: SQL Editor › New query › Run
-- =====================================================================
alter table public.profiles add column if not exists page_layouts jsonb;
-- Formato: {"financas": [{"id":"hero","on":true,"size":"full"}, ...], "tarefas": [...]}
alter table public.profiles drop constraint if exists profiles_page_layouts_check;
alter table public.profiles add constraint profiles_page_layouts_check
  check (page_layouts is null or (jsonb_typeof(page_layouts) = 'object' and pg_column_size(page_layouts) < 32000));
