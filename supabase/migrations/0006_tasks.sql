-- =====================================================================
-- Tarefas: agenda (tarefas com data/hora/prioridade), rotina (se repete
-- por dia da semana, com marcação por dia) e listas (compras/checklist).
-- Rode no Supabase: SQL Editor › New query › cole tudo › Run
-- =====================================================================

create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  notes        text not null default '' check (char_length(notes) <= 1000),
  due_date     date,                 -- vazio = "sem data"
  due_time     time,
  priority     text not null default 'nenhuma' check (priority in ('alta','media','baixa','nenhuma')),
  person_id    uuid,
  done_at      timestamptz,
  created_by   uuid default auth.uid() references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  foreign key (person_id, household_id) references public.people(id, household_id) on delete set null (person_id)
);
create index if not exists tasks_household_date on public.tasks(household_id, due_date);
create index if not exists tasks_open on public.tasks(household_id) where done_at is null;

create table if not exists public.routine_items (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 80),
  note         text not null default '' check (char_length(note) <= 120),
  time         time,
  weekdays     smallint[] not null default '{0,1,2,3,4,5,6}'  -- 0 = domingo … 6 = sábado
               check (weekdays <@ '{0,1,2,3,4,5,6}'::smallint[] and cardinality(weekdays) between 1 and 7),
  sort         int not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  unique (id, household_id)
);

create table if not exists public.routine_checks (
  item_id      uuid not null,
  household_id uuid not null,
  date         date not null,
  done_at      timestamptz not null default now(),
  primary key (item_id, date),
  foreign key (item_id, household_id) references public.routine_items(id, household_id) on delete cascade
);
create index if not exists routine_checks_household_date on public.routine_checks(household_id, date);

create table if not exists public.lists (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 40),
  kind         text not null default 'checklist' check (kind in ('compras','checklist')),
  color        text not null default '#8aab7b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  daily_reset  boolean not null default false,   -- desmarca tudo a cada dia (ex.: autocuidado)
  sort         int not null default 0,
  created_at   timestamptz not null default now(),
  unique (id, household_id)
);

create table if not exists public.list_items (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  list_id      uuid not null,
  text         text not null check (char_length(text) between 1 and 120),
  done_on      date,                 -- dia em que foi marcado (vazio = não marcado)
  sort         int not null default 0,
  created_at   timestamptz not null default now(),
  foreign key (list_id, household_id) references public.lists(id, household_id) on delete cascade
);
create index if not exists list_items_list on public.list_items(list_id);

alter table public.tasks          enable row level security;
alter table public.routine_items  enable row level security;
alter table public.routine_checks enable row level security;
alter table public.lists          enable row level security;
alter table public.list_items     enable row level security;

drop policy if exists "membros" on public.tasks;
drop policy if exists "membros" on public.routine_items;
drop policy if exists "membros" on public.routine_checks;
drop policy if exists "membros" on public.lists;
drop policy if exists "membros" on public.list_items;
create policy "membros" on public.tasks          for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.routine_items  for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.routine_checks for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.lists          for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.list_items     for all using (public.is_member(household_id)) with check (public.is_member(household_id));
