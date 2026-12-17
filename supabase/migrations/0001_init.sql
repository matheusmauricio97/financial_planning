-- =====================================================================
-- Organizando suas finanças — estrutura inicial do banco (Supabase)
-- Rode este arquivo inteiro no Supabase: SQL Editor › New query › Run
-- =====================================================================


-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

-- Uma "casa" agrupa as finanças. Pode ter 1 pessoa ou um casal.
create table public.households (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default 'Minhas finanças' check (char_length(name) between 1 and 60),
  owner_id   uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'member' check (role in ('owner','member')),
  created_at   timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index on public.household_members(user_id);

create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text check (char_length(full_name) <= 60),
  household_id uuid references public.households(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- "Quem" dos lançamentos. Pode estar ligado a um usuário (quem aceitou convite) ou ser só um nome.
create table public.people (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 30),
  user_id      uuid references auth.users(id) on delete set null,
  sort         int  not null default 0,
  created_at   timestamptz not null default now(),
  unique (id, household_id)
);

create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 30),
  color        text not null default '#b0aca6' check (color ~ '^#[0-9a-fA-F]{6}$'),
  is_goals     boolean not null default false,   -- categoria especial ligada às metas
  sort         int not null default 0,
  created_at   timestamptz not null default now(),
  unique (household_id, name),
  unique (id, household_id)
);
create unique index categories_one_goals on public.categories(household_id) where is_goals;

create table public.subcategories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  category_id  uuid not null,
  name         text not null check (char_length(name) between 1 and 30),
  sort         int not null default 0,
  unique (category_id, name),
  unique (id, household_id),
  foreign key (category_id, household_id) references public.categories(id, household_id) on delete cascade
);

create table public.goals (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 40),
  target        numeric(12,2) not null check (target > 0),
  initial_saved numeric(12,2) not null default 0 check (initial_saved >= 0),
  due_month     date not null,
  color         text not null default '#4f8bdc' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at    timestamptz not null default now(),
  unique (household_id, name),
  unique (id, household_id)
);

create table public.transactions (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households(id) on delete cascade,
  type           text not null check (type in ('in','out')),
  amount         numeric(12,2) not null check (amount > 0 and amount < 100000000),
  date           date not null,
  description    text not null default '' check (char_length(description) <= 60),
  person_id      uuid,
  category_id    uuid,
  subcategory_id uuid,
  goal_id        uuid,
  group_id       uuid,                                   -- parcelas/repetições criadas juntas
  installment_n  int check (installment_n between 1 and 120),
  installment_of int check (installment_of between 2 and 120),
  repeat_kind    text check (repeat_kind in ('p','m')),  -- p = parcelado, m = todo mês
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  foreign key (person_id, household_id)      references public.people(id, household_id)        on delete set null (person_id),
  foreign key (category_id, household_id)    references public.categories(id, household_id)    on delete set null (category_id),
  foreign key (subcategory_id, household_id) references public.subcategories(id, household_id) on delete set null (subcategory_id),
  foreign key (goal_id, household_id)        references public.goals(id, household_id)         on delete set null (goal_id)
);
create index on public.transactions(household_id, date);
create index on public.transactions(goal_id) where goal_id is not null;
create index on public.transactions(group_id) where group_id is not null;

-- Contas fixas (repetem todo mês)
create table public.bills (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households(id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 40),
  amount         numeric(12,2) not null check (amount > 0 and amount < 100000000),
  due_day        int not null check (due_day between 1 and 31),
  person_id      uuid,
  category_id    uuid,
  subcategory_id uuid,
  goal_id        uuid,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  unique (id, household_id),
  foreign key (person_id, household_id)      references public.people(id, household_id)        on delete set null (person_id),
  foreign key (category_id, household_id)    references public.categories(id, household_id)    on delete set null (category_id),
  foreign key (subcategory_id, household_id) references public.subcategories(id, household_id) on delete set null (subcategory_id),
  foreign key (goal_id, household_id)        references public.goals(id, household_id)         on delete set null (goal_id)
);

-- Marcação de "paga" por mês (month = primeiro dia do mês). Guarda o valor pago naquele mês.
create table public.bill_payments (
  bill_id      uuid not null,
  household_id uuid not null,
  month        date not null check (extract(day from month) = 1),
  amount       numeric(12,2) not null check (amount > 0),
  paid_at      timestamptz not null default now(),
  primary key (bill_id, month),
  foreign key (bill_id, household_id) references public.bills(id, household_id) on delete cascade
);
create index on public.bill_payments(household_id, month);

-- Assinatura (uma por casa). Só o servidor (webhook do pagamento) altera.
create table public.subscriptions (
  household_id             uuid primary key references public.households(id) on delete cascade,
  status                   text not null default 'trialing'
                           check (status in ('trialing','active','past_due','canceled','expired')),
  plan                     text not null default 'mensal',
  trial_ends_at            timestamptz not null default (now() + interval '14 days'),
  current_period_end       timestamptz,
  provider                 text,           -- 'stripe' | 'mercadopago' | 'asaas'
  provider_customer_id     text,
  provider_subscription_id text,
  updated_at               timestamptz not null default now()
);

create table public.invites (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  email        text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  token        uuid not null unique default gen_random_uuid(),
  created_by   uuid default auth.uid() references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default (now() + interval '7 days'),
  accepted_at  timestamptz
);

-- ---------------------------------------------------------------------
-- Segurança: cada pessoa só enxerga a(s) casa(s) de que faz parte
-- ---------------------------------------------------------------------

create or replace function public.is_member(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.household_members m where m.household_id = h and m.user_id = auth.uid());
$$;

create or replace function public.is_owner(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.households x where x.id = h and x.owner_id = auth.uid());
$$;

alter table public.households        enable row level security;
alter table public.household_members enable row level security;
alter table public.profiles          enable row level security;
alter table public.people            enable row level security;
alter table public.categories        enable row level security;
alter table public.subcategories     enable row level security;
alter table public.goals             enable row level security;
alter table public.transactions      enable row level security;
alter table public.bills             enable row level security;
alter table public.bill_payments     enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.invites           enable row level security;

create policy "membros veem a casa"       on public.households for select using (public.is_member(id));
create policy "dono edita a casa"         on public.households for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "membros veem membros"      on public.household_members for select using (public.is_member(household_id));
create policy "sair ou dono remove"       on public.household_members for delete using (user_id = auth.uid() or public.is_owner(household_id));

create policy "perfil próprio (ler)"      on public.profiles for select using (id = auth.uid());
create policy "perfil próprio (editar)"   on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and (household_id is null or public.is_member(household_id)));

-- Tabelas de dados: membros da casa podem tudo dentro da própria casa
create policy "membros" on public.people        for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.categories    for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.subcategories for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.goals         for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.transactions  for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.bills         for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "membros" on public.bill_payments for all using (public.is_member(household_id)) with check (public.is_member(household_id));

create policy "membros veem assinatura"   on public.subscriptions for select using (public.is_member(household_id));
-- (sem insert/update/delete: só o servidor, com a chave de serviço, altera assinatura)

create policy "membros veem convites"     on public.invites for select using (public.is_member(household_id));
create policy "membros criam convites"    on public.invites for insert with check (public.is_member(household_id));
create policy "membros apagam convites"   on public.invites for delete using (public.is_member(household_id));

-- ---------------------------------------------------------------------
-- Quanto já foi guardado em cada meta (valor inicial + lançamentos até hoje + contas pagas)
-- ---------------------------------------------------------------------
create or replace view public.goal_progress with (security_invoker = on) as
select g.id as goal_id, g.household_id,
  greatest(0,
    g.initial_saved
    + coalesce((select sum(case when t.type = 'out' then t.amount else -t.amount end)
                from public.transactions t
                where t.goal_id = g.id and t.date <= (now() at time zone 'America/Sao_Paulo')::date), 0)
    + coalesce((select sum(p.amount) from public.bill_payments p
                join public.bills b on b.id = p.bill_id where b.goal_id = g.id), 0)
  )::numeric(12,2) as saved
from public.goals g;

-- ---------------------------------------------------------------------
-- Categorias padrão de uma casa nova
-- ---------------------------------------------------------------------
create or replace function public.seed_categories(h uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  r record; cid uuid; i int := 0; j int;
  s text;
begin
  for r in select * from (values
    ('Moradia','#4f8bdc', array['Aluguel','Condomínio','Manutenção'], false),
    ('Mercado','#6aae5a', array['Supermercado','Feira','Padaria'], false),
    ('Contas e assinaturas','#6650d0', array['Luz','Água','Internet','Celular','Streaming'], false),
    ('Transporte','#dd7330', array['Combustível','App de transporte','Estacionamento'], false),
    ('Empréstimos e cartões','#4a9e98', array['Cartão de crédito','Financiamento','Empréstimo'], false),
    ('Saúde','#d9534f', array['Farmácia','Plano de saúde','Consultas'], false),
    ('Roupas','#e59aab', array[]::text[], false),
    ('Lazer','#e0b13c', array['Restaurantes','Cinema','Viagens'], false),
    ('Trabalho','#8aab7b', array['Salário','Freela','Bônus'], false),
    ('Investimentos','#2f6f9f', array['Rendimentos','Aportes'], false),
    ('Metas','#9bc53d', array[]::text[], true),
    ('Outros','#b0aca6', array[]::text[], false)
  ) as v(name, color, subs, is_goals)
  loop
    insert into public.categories(household_id, name, color, is_goals, sort)
    values (h, r.name, r.color, r.is_goals, i) returning id into cid;
    j := 0;
    foreach s in array r.subs loop
      insert into public.subcategories(household_id, category_id, name, sort) values (h, cid, s, j);
      j := j + 1;
    end loop;
    i := i + 1;
  end loop;
end $$;
revoke execute on function public.seed_categories(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Cadastro: cria casa, perfil, pessoa, categorias e teste grátis
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  h  uuid;
  nm text := left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)), 30);
begin
  insert into public.households(owner_id, name) values (new.id, left('Finanças de ' || nm, 60)) returning id into h;
  insert into public.household_members(household_id, user_id, role) values (h, new.id, 'owner');
  insert into public.profiles(id, full_name, household_id) values (new.id, nm, h);
  insert into public.people(household_id, name, user_id, sort) values (h, nm, new.id, 0);
  perform public.seed_categories(h);
  insert into public.subscriptions(household_id) values (h);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Convite do parceiro(a)
-- ---------------------------------------------------------------------
create or replace function public.accept_invite(p_token uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  inv public.invites;
  my_email text;
  nm text;
begin
  if auth.uid() is null then raise exception 'Faça login para aceitar o convite'; end if;
  select * into inv from public.invites
   where token = p_token and accepted_at is null and expires_at > now()
   for update;
  if not found then raise exception 'Convite inválido ou expirado'; end if;

  select email into my_email from auth.users where id = auth.uid();
  if lower(inv.email) <> lower(my_email) then
    raise exception 'Este convite foi enviado para outro e-mail (%).', inv.email;
  end if;

  insert into public.household_members(household_id, user_id, role)
  values (inv.household_id, auth.uid(), 'member') on conflict do nothing;

  select full_name into nm from public.profiles where id = auth.uid();
  if not exists (select 1 from public.people where household_id = inv.household_id and user_id = auth.uid()) then
    insert into public.people(household_id, name, user_id, sort)
    values (inv.household_id, left(coalesce(nm, 'Parceiro(a)'), 30), auth.uid(), 1);
  end if;

  update public.profiles set household_id = inv.household_id where id = auth.uid();
  update public.invites set accepted_at = now() where id = inv.id;
  return inv.household_id;
end $$;
revoke execute on function public.accept_invite(uuid) from public, anon;
grant execute on function public.accept_invite(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Excluir a própria conta (LGPD). Apaga casas das quais a pessoa é dona.
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  delete from public.households where owner_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------
-- Acesso liberado? (teste grátis válido ou assinatura ativa)
-- Usado pelo app quando a cobrança for ligada (BILLING_ENFORCED=true).
-- ---------------------------------------------------------------------
create or replace function public.has_access(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member(h) and exists (
    select 1 from public.subscriptions s
    where s.household_id = h
      and (   (s.status = 'trialing' and s.trial_ends_at > now())
           or (s.status in ('active','past_due') and coalesce(s.current_period_end, now()) > now() - interval '3 days'))
  );
$$;
