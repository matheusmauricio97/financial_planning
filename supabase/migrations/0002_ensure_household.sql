-- =====================================================================
-- Garante que o usuário logado tenha suas finanças (casa, perfil, pessoa,
-- categorias e teste grátis). Corrige contas criadas antes de o banco estar
-- configurado. Pode rodar mais de uma vez sem problema.
-- Rode no Supabase: SQL Editor › New query › cole tudo › Run
-- =====================================================================

create or replace function public.ensure_household()
returns uuid language plpgsql security definer set search_path = public as $$
declare
  u  uuid := auth.uid();
  h  uuid;
  em text;
  meta jsonb;
  nm text;
begin
  if u is null then raise exception 'Não autenticado'; end if;

  -- Já está tudo certo?
  select p.household_id into h from public.profiles p where p.id = u;
  if h is not null and exists (select 1 from public.household_members m where m.household_id = h and m.user_id = u) then
    return h;
  end if;

  select email, raw_user_meta_data into em, meta from auth.users where id = u;
  nm := left(coalesce(nullif(trim(meta->>'full_name'), ''), split_part(em, '@', 1), 'Eu'), 30);

  -- Já participa de alguma casa? Usa ela (prioriza a que é dono).
  select m.household_id into h from public.household_members m
   where m.user_id = u order by (m.role = 'owner') desc, m.created_at limit 1;

  -- Senão, cria tudo do zero.
  if h is null then
    insert into public.households(owner_id, name) values (u, left('Finanças de ' || nm, 60)) returning id into h;
    insert into public.household_members(household_id, user_id, role) values (h, u, 'owner');
    insert into public.people(household_id, name, user_id, sort) values (h, nm, u, 0);
    perform public.seed_categories(h);
    insert into public.subscriptions(household_id) values (h) on conflict do nothing;
  end if;

  insert into public.profiles(id, full_name, household_id) values (u, nm, h)
  on conflict (id) do update set household_id = excluded.household_id;
  return h;
end $$;

revoke execute on function public.ensure_household() from public, anon;
grant execute on function public.ensure_household() to authenticated;
