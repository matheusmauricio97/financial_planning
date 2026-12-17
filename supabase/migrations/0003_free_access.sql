-- =====================================================================
-- Acesso grátis para sempre + administrador do site
--
-- ANTES DE RODAR: troque o e-mail na linha marcada com  >>>  lá no fim
-- pelo e-mail da SUA conta no app. Depois: SQL Editor › New query › Run
-- =====================================================================

-- Administradores do site (podem dar acesso grátis pelo app, em Mais › Administração)
create table if not exists public.app_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
drop policy if exists "admin vê a si mesmo" on public.app_admins;
create policy "admin vê a si mesmo" on public.app_admins for select using (user_id = auth.uid());

create or replace function public.is_app_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;
grant execute on function public.is_app_admin() to authenticated;

-- Lista de e-mails que nunca pagam (vale mesmo para quem ainda vai se cadastrar)
create table if not exists public.free_access (
  email      text primary key check (email = lower(email) and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  note       text check (char_length(note) <= 100),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.free_access enable row level security;
drop policy if exists "admins gerenciam" on public.free_access;
create policy "admins gerenciam" on public.free_access for all
  using (public.is_app_admin()) with check (public.is_app_admin());

-- A casa é grátis se QUALQUER pessoa dela estiver na lista
create or replace function public.household_is_free(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member(h) and exists (
    select 1 from public.household_members m
    join auth.users u on u.id = m.user_id
    join public.free_access f on f.email = lower(u.email)
    where m.household_id = h
  );
$$;
grant execute on function public.household_is_free(uuid) to authenticated;

-- Acesso liberado: grátis para sempre OU teste válido OU assinatura em dia
create or replace function public.has_access(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member(h) and (
    public.household_is_free(h)
    or exists (
      select 1 from public.subscriptions s
      where s.household_id = h
        and (   (s.status = 'trialing' and s.trial_ends_at > now())
             or (s.status in ('active','past_due') and coalesce(s.current_period_end, now()) > now() - interval '3 days'))
    )
  );
$$;

-- ---------------------------------------------------------------------
-- Você vira administrador e ganha acesso grátis para sempre
-- ---------------------------------------------------------------------
do $$
declare
  meu_email text := lower(trim('SEU-EMAIL@exemplo.com'));   -- >>> TROQUE AQUI pelo seu e-mail
  uid uuid;
begin
  if meu_email = 'seu-email@exemplo.com' then
    raise exception 'Troque SEU-EMAIL@exemplo.com pelo seu e-mail na linha marcada com >>> e rode de novo.';
  end if;
  insert into public.free_access(email, note) values (meu_email, 'Dono do site') on conflict (email) do nothing;
  select id into uid from auth.users where lower(email) = meu_email;
  if uid is null then
    raise exception 'Não achei uma conta com o e-mail %. Crie sua conta no site primeiro (ou confira o e-mail) e rode de novo.', meu_email;
  end if;
  insert into public.app_admins(user_id) values (uid) on conflict do nothing;
  raise notice 'Pronto: % é administrador e tem acesso grátis para sempre.', meu_email;
end $$;
