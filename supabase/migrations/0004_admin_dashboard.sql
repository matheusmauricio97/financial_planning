-- =====================================================================
-- Painel de administração: números do negócio, clientes e pagamentos.
-- Tudo aqui só responde para administradores (tabela app_admins).
-- Rode no Supabase: SQL Editor › New query › cole tudo › Run
-- =====================================================================

-- Histórico de pagamentos (o webhook do provedor grava aqui quando a cobrança for ligada)
create table if not exists public.payments (
  id                  uuid primary key default gen_random_uuid(),
  household_id        uuid references public.households(id) on delete set null,
  provider            text,
  provider_payment_id text unique,
  amount              numeric(12,2) not null check (amount >= 0),
  status              text not null check (status in ('paid','pending','failed','refunded')),
  paid_at             timestamptz,
  created_at          timestamptz not null default now()
);
create index if not exists payments_paid_at on public.payments(paid_at);
alter table public.payments enable row level security;
drop policy if exists "membros veem pagamentos da casa" on public.payments;
create policy "membros veem pagamentos da casa" on public.payments for select using (public.is_member(household_id));

-- Situação de uma casa em texto simples
create or replace function public.household_state(h uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.household_members m join auth.users u on u.id = m.user_id
                 join public.free_access f on f.email = lower(u.email) where m.household_id = h) then 'free'
    when s.status = 'trialing' and s.trial_ends_at > now() then 'trialing'
    when s.status = 'trialing' then 'trial_expired'
    else coalesce(s.status, 'trial_expired')
  end
  from (select 1) x left join public.subscriptions s on s.household_id = h;
$$;
revoke execute on function public.household_state(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Números gerais
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_app_admin() then raise exception 'Acesso restrito ao administrador'; end if;

  with st as (
    select h.id, public.household_state(h.id) as state, s.trial_ends_at
    from public.households h left join public.subscriptions s on s.household_id = h.id
  ),
  months as (
    select to_char(date_trunc('month', now()) - (i || ' months')::interval, 'YYYY-MM') as m
    from generate_series(0, 11) i
  )
  select jsonb_build_object(
    'users_total',      (select count(*) from auth.users),
    'users_7d',         (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d',        (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'users_unconfirmed',(select count(*) from auth.users where email_confirmed_at is null),
    'active_users_7d',  (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'households_total', (select count(*) from public.households),
    'shared_households',(select count(*) from (select household_id from public.household_members group by household_id having count(*) > 1) x),
    'status',           (select coalesce(jsonb_object_agg(state, n), '{}'::jsonb) from (select state, count(*) n from st group by state) x),
    'trials_ending_7d', (select count(*) from st where state = 'trialing' and trial_ends_at < now() + interval '7 days'),
    'tx_total',         (select count(*) from public.transactions),
    'tx_30d',           (select count(*) from public.transactions where created_at > now() - interval '30 days'),
    'active_households_30d', (select count(distinct household_id) from public.transactions where created_at > now() - interval '30 days'),
    'bills_total',      (select count(*) from public.bills where active),
    'goals_total',      (select count(*) from public.goals),
    'revenue_month',    (select coalesce(sum(amount), 0) from public.payments where status = 'paid' and paid_at >= date_trunc('month', now())),
    'revenue_prev_month',(select coalesce(sum(amount), 0) from public.payments where status = 'paid'
                           and paid_at >= date_trunc('month', now()) - interval '1 month' and paid_at < date_trunc('month', now())),
    'revenue_total',    (select coalesce(sum(amount), 0) from public.payments where status = 'paid'),
    'failed_30d',       (select count(*) from public.payments where status = 'failed' and created_at > now() - interval '30 days'),
    'signups_by_month', (select jsonb_agg(jsonb_build_object('m', m.m, 'n',
                           (select count(*) from auth.users u where to_char(u.created_at, 'YYYY-MM') = m.m)) order by m.m) from months m),
    'revenue_by_month', (select jsonb_agg(jsonb_build_object('m', m.m, 'v',
                           (select coalesce(sum(p.amount), 0) from public.payments p where p.status = 'paid' and to_char(p.paid_at, 'YYYY-MM') = m.m)) order by m.m) from months m),
    'recent_payments',  (select coalesce(jsonb_agg(x order by x.at desc), '[]'::jsonb) from (
                           select p.amount, p.status, coalesce(p.paid_at, p.created_at) as at, hh.name as household,
                                  (select u.email from auth.users u where u.id = hh.owner_id) as email
                           from public.payments p left join public.households hh on hh.id = p.household_id
                           order by coalesce(p.paid_at, p.created_at) desc limit 10) x)
  ) into r;
  return r;
end $$;
revoke execute on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;

-- ---------------------------------------------------------------------
-- Lista de clientes (busca por e-mail ou nome)
-- ---------------------------------------------------------------------
create or replace function public.admin_customers(q text default '', lim int default 50, off int default 0)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_app_admin() then raise exception 'Acesso restrito ao administrador'; end if;
  select jsonb_build_object(
    'total', (select count(*) from auth.users u left join public.profiles p on p.id = u.id
              where q = '' or u.email ilike '%' || q || '%' or p.full_name ilike '%' || q || '%'),
    'rows', coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb))
  into r
  from (
    select u.id, u.email, p.full_name as name, u.created_at, u.last_sign_in_at,
           u.email_confirmed_at is not null as confirmed,
           p.household_id, hh.name as household,
           (hh.owner_id = u.id) as is_owner,
           public.household_state(p.household_id) as state,
           s.trial_ends_at, s.current_period_end,
           (select count(*) from public.household_members m where m.household_id = p.household_id) as members,
           (select count(*) from public.transactions t where t.household_id = p.household_id) as tx_count,
           (select max(t.created_at) from public.transactions t where t.household_id = p.household_id) as last_tx_at
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.households hh on hh.id = p.household_id
    left join public.subscriptions s on s.household_id = p.household_id
    where q = '' or u.email ilike '%' || q || '%' or p.full_name ilike '%' || q || '%'
    order by u.created_at desc
    limit least(greatest(lim, 1), 200) offset greatest(off, 0)
  ) x;
  return r;
end $$;
revoke execute on function public.admin_customers(text, int, int) from public, anon;
grant execute on function public.admin_customers(text, int, int) to authenticated;

-- ---------------------------------------------------------------------
-- Ação: estender o teste grátis de uma casa
-- ---------------------------------------------------------------------
create or replace function public.admin_extend_trial(h uuid, days int)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare novo timestamptz;
begin
  if not public.is_app_admin() then raise exception 'Acesso restrito ao administrador'; end if;
  if days < 1 or days > 365 then raise exception 'Escolha de 1 a 365 dias'; end if;
  update public.subscriptions
     set trial_ends_at = greatest(trial_ends_at, now()) + (days || ' days')::interval,
         status = case when status in ('trialing','expired','canceled') then 'trialing' else status end,
         updated_at = now()
   where household_id = h
  returning trial_ends_at into novo;
  if novo is null then raise exception 'Casa não encontrada'; end if;
  return novo;
end $$;
revoke execute on function public.admin_extend_trial(uuid, int) from public, anon;
grant execute on function public.admin_extend_trial(uuid, int) to authenticated;
