'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PostgrestError } from '@supabase/supabase-js';
import { supabaseBrowser } from '@/lib/supabase/client';
import { GREY, monthStart, nextMonthStart } from '@/lib/format';
import type { Bill, Category, Goal, Household, Payment, Person, Subcategory, Subscription, Tx } from '@/lib/types';

type ToastT = { msg: string; undo?: () => void | Promise<void> };
export type MonthData = { tx: Tx[]; payments: Payment[] };

const START_KEY = 'month-start-day';
const readStartDay = () => {
  try { const v = Number(localStorage.getItem(START_KEY)); return v >= 1 && v <= 31 ? v : 1; } catch { return 1; }
};
/** Mês que deve abrir hoje, dado o dia de virada (1 = mês atual). */
export const effectiveMonth = (startDay: number, now = new Date()) => {
  const next = startDay > 1 && now.getDate() >= startDay;
  const d = new Date(now.getFullYear(), now.getMonth() + (next ? 1 : 0), 1);
  return { y: d.getFullYear(), m: d.getMonth() };
};

type Ctx = {
  sb: ReturnType<typeof supabaseBrowser>;
  ready: boolean;
  fatal: string;
  me: { id: string; email: string };
  household: Household;
  isOwner: boolean;
  people: Person[];
  cats: Category[];
  subs: Subcategory[];
  goals: Goal[];
  goalSaved: Record<string, number>;
  bills: Bill[];
  payments: Payment[];
  tx: Tx[];
  sub: Subscription | null;
  /** Conta grátis para sempre (lista de e-mails do administrador) */
  isFree: boolean;
  /** Administrador do site */
  isAdmin: boolean;
  month: { y: number; m: number };
  setMonth: (y: number, m: number) => void;
  shiftMonth: (d: number) => void;
  refresh: () => Promise<void>;
  /** Executa uma operação no banco; mostra erro se falhar e recarrega os dados. */
  run: (op: PromiseLike<{ error: PostgrestError | null }>, okMsg?: string, undo?: ToastT['undo']) => Promise<boolean>;
  toast: (msg: string, undo?: ToastT['undo']) => void;
  setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
  /** Dia a partir do qual o app abre no mês seguinte (1 = sempre o mês atual) */
  startDay: number;
  saveStartDay: (d: number) => Promise<void>;
  /** Mês que o app mostra ao abrir, segundo a preferência */
  homeMonth: () => { y: number; m: number };
  /** Dados (lançamentos e contas pagas) de um mês qualquer, carregados sob demanda */
  monthData: (y: number, m: number) => MonthData | undefined;
  ensureMonth: (y: number, m: number) => void;
  /** Atualiza as contas pagas de um mês (na hora), seja o mês selecionado ou outro */
  patchPayments: (ms: string, fn: (ps: Payment[]) => Payment[]) => void;
  catOf: (id: string | null) => Category;
  subOf: (id: string | null) => Subcategory | undefined;
  personOf: (id: string | null) => Person | undefined;
  goalCat: Category | undefined;
};

const C = createContext<Ctx | null>(null);
export const useFin = () => {
  const c = useContext(C);
  if (!c) throw new Error('useFin fora do FinanceProvider');
  return c;
};

const NOCAT: Category = { id: '', name: 'Sem categoria', color: GREY, is_goals: false, sort: 999 };
const n = <T extends Record<string, unknown>>(rows: T[] | null, keys: string[]) =>
  (rows ?? []).map((r) => {
    const o: Record<string, unknown> = { ...r };
    keys.forEach((k) => o[k] != null && (o[k] = Number(o[k])));
    return o as T;
  });

export function friendlyDbError(e: PostgrestError | { message: string }) {
  const m = (e.message ?? '').toLowerCase();
  if (m.includes('ensure_household'))
    return 'Falta uma atualização no banco: no Supabase, rode o arquivo supabase/migrations/0002_ensure_household.sql (SQL Editor › Run) e recarregue a página.';
  if (m.includes('does not exist') || m.includes('schema cache') || m.includes('could not find the table'))
    return 'O banco de dados ainda não foi configurado: no Supabase, rode o arquivo supabase/migrations/0001_init.sql (SQL Editor › Run) e recarregue a página.';
  if (m.includes('duplicate key')) return 'Já existe um item com esse nome.';
  if (m.includes('row-level security') || m.includes('permission')) return 'Você não tem permissão para isso.';
  if (m.includes('check constraint')) return 'Algum valor está fora do permitido. Confira os campos.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sem conexão. Verifique a internet e tente de novo.';
  return e.message;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const sb = supabaseBrowser();
  const [startDay, setStartDay] = useState(readStartDay);
  const [month, setM] = useState(() => effectiveMonth(readStartDay()));
  const touched = useRef(false); // a pessoa já navegou de mês nesta sessão
  const prefLoaded = useRef(false);
  const [other, setOther] = useState<Record<string, MonthData>>({});
  const loadingOther = useRef(new Set<string>());
  const [ready, setReady] = useState(false);
  const [fatal, setFatal] = useState('');
  const [me, setMe] = useState({ id: '', email: '' });
  const [household, setHousehold] = useState<Household>({ id: '', name: '', owner_id: '' });
  const [people, setPeople] = useState<Person[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [subs, setSubs] = useState<Subcategory[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalSaved, setGoalSaved] = useState<Record<string, number>>({});
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [tx, setTx] = useState<Tx[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [isFree, setIsFree] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toastS, setToastS] = useState<ToastT | null>(null);
  const tRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hRef = useRef('');

  const toast = useCallback((msg: string, undo?: ToastT['undo']) => {
    setToastS({ msg, undo });
    clearTimeout(tRef.current);
    tRef.current = setTimeout(() => setToastS(null), undo ? 6000 : 3500);
  }, []);

  const load = useCallback(
    async (y: number, m: number) => {
      try {
        let h = hRef.current || undefined;
        if (!h) {
        const { data: u } = await sb.auth.getUser();
        if (!u.user) {
          location.href = '/entrar';
          return;
        }
        setMe({ id: u.user.id, email: u.user.email ?? '' });
        const { data: prof, error: pe } = await sb.from('profiles').select('household_id').eq('id', u.user.id).maybeSingle();
        if (pe) throw pe;
        h = prof?.household_id as string | undefined;
        if (!h) {
          // Conta criada antes de o banco estar pronto (ou perfil incompleto): cria/recupera as finanças.
          const { data: made, error: re } = await sb.rpc('ensure_household');
          if (re) throw re;
          h = made as string;
        }
        if (!h) throw new Error('Não encontramos suas finanças. Saia e entre de novo.');
        }
        hRef.current = h;
        // Preferência de mês, lida uma vez (se a migração 0007 ainda não rodou, fica a cópia local)
        if (!prefLoaded.current) {
        prefLoaded.current = true;
        const { data: pref } = await sb.from('profiles').select('month_start_day').eq('id', (await sb.auth.getSession()).data.session?.user.id ?? '').maybeSingle();
        const sd = Number((pref as { month_start_day?: number } | null)?.month_start_day ?? 0);
        if (sd >= 1 && sd <= 31) {
          setStartDay(sd);
          try { localStorage.setItem(START_KEY, String(sd)); } catch {}
          const eff = effectiveMonth(sd);
          if (!touched.current && (eff.y !== y || eff.m !== m)) { setM(eff); return; }
        }
        }
        const ms = monthStart(y, m), me_ = nextMonthStart(y, m);
        const [hh, pp, cc, ss, gg, gp, bb, su, tt, pay] = await Promise.all([
          sb.from('households').select('id,name,owner_id').eq('id', h).single(),
          sb.from('people').select('id,name,user_id,sort').eq('household_id', h).order('sort').order('created_at'),
          sb.from('categories').select('id,name,color,is_goals,sort').eq('household_id', h).order('sort').order('name'),
          sb.from('subcategories').select('id,category_id,name,sort').eq('household_id', h).order('sort').order('name'),
          sb.from('goals').select('id,name,target,initial_saved,due_month,color').eq('household_id', h).order('created_at'),
          sb.from('goal_progress').select('goal_id,saved').eq('household_id', h),
          sb.from('bills').select('id,name,amount,due_day,person_id,category_id,subcategory_id,goal_id,active,created_at').eq('household_id', h).order('due_day'),
          sb.from('subscriptions').select('status,plan,trial_ends_at,current_period_end,provider').eq('household_id', h).maybeSingle(),
          sb.from('transactions')
            .select('id,type,amount,date,description,person_id,category_id,subcategory_id,goal_id,group_id,installment_n,installment_of,repeat_kind')
            .eq('household_id', h).gte('date', ms).lt('date', me_).order('date', { ascending: false }).order('created_at', { ascending: false }),
          sb.from('bill_payments').select('bill_id,month,amount').eq('household_id', h).eq('month', ms),
        ]);
        const firstErr = [hh, pp, cc, ss, gg, gp, bb, su, tt, pay].find((r) => r.error)?.error;
        if (firstErr) throw firstErr;
        setHousehold(hh.data as Household);
        setPeople((pp.data ?? []) as Person[]);
        setCats((cc.data ?? []) as Category[]);
        setSubs((ss.data ?? []) as Subcategory[]);
        setGoals(n(gg.data as Goal[], ['target', 'initial_saved']));
        setGoalSaved(Object.fromEntries((gp.data ?? []).map((r: { goal_id: string; saved: number }) => [r.goal_id, Number(r.saved)])));
        setBills(n(bb.data as Bill[], ['amount']));
        setSub((su.data as Subscription) ?? null);
        setTx(n(tt.data as Tx[], ['amount']));
        setPayments(n(pay.data as Payment[], ['amount']));
        loadingOther.current.clear();
        setOther({});
        // Grátis/admin (se a migração 0003 ainda não rodou, só fica falso)
        const [fr, ad] = await Promise.all([sb.rpc('household_is_free', { h }), sb.rpc('is_app_admin')]);
        setIsFree(fr.data === true);
        setIsAdmin(ad.data === true);
        setFatal('');
      } catch (e) {
        setFatal(friendlyDbError(e as PostgrestError));
      } finally {
        setReady(true);
      }
    },
    [sb],
  );

  useEffect(() => {
    load(month.y, month.m);
  }, [load, month.y, month.m]);

  const refresh = useCallback(() => load(month.y, month.m), [load, month.y, month.m]);

  const run = useCallback<Ctx['run']>(
    async (op, okMsg, undo) => {
      const { error } = await op;
      if (error) {
        toast(friendlyDbError(error));
        void refresh();
        return false;
      }
      if (okMsg) toast(okMsg, undo);
      void refresh();
      return true;
    },
    [refresh, toast],
  );

  const setMonth = useCallback((y: number, m: number) => setM({ y, m }), []);
  const shiftMonth = useCallback((d: number) => { touched.current = true; setM((s) => {
    const t = new Date(s.y, s.m + d, 1);
    return { y: t.getFullYear(), m: t.getMonth() };
  }); }, []);

  const homeMonth = useCallback(() => effectiveMonth(startDay), [startDay]);

  const saveStartDay = useCallback(async (d: number) => {
    const v = Math.min(31, Math.max(1, Math.round(d) || 1));
    setStartDay(v);
    try { localStorage.setItem(START_KEY, String(v)); } catch {}
    touched.current = false;
    setM(effectiveMonth(v));
    const { error } = await sb.from('profiles').update({ month_start_day: v }).eq('id', me.id);
    toast(error ? 'Preferência salva só neste aparelho (falta rodar 0007_month_start_day.sql no Supabase).' : 'Preferência salva');
  }, [sb, me.id, toast]);

  const ensureMonth = useCallback((y: number, m: number) => {
    const key = monthStart(y, m);
    if (!hRef.current || loadingOther.current.has(key)) return;
    loadingOther.current.add(key);
    const h = hRef.current;
    Promise.all([
      sb.from('transactions')
        .select('id,type,amount,date,description,person_id,category_id,subcategory_id,goal_id,group_id,installment_n,installment_of,repeat_kind')
        .eq('household_id', h).gte('date', key).lt('date', nextMonthStart(y, m)).order('date', { ascending: false }),
      sb.from('bill_payments').select('bill_id,month,amount').eq('household_id', h).eq('month', key),
    ]).then(([t, p]) => {
      if (t.error || p.error) { loadingOther.current.delete(key); return; }
      setOther((o) => ({ ...o, [key]: { tx: n(t.data as Tx[], ['amount']), payments: n(p.data as Payment[], ['amount']) } }));
    });
  }, [sb]);

  const selKey = monthStart(month.y, month.m);
  const monthData = useCallback((y: number, m: number) => {
    const key = monthStart(y, m);
    return key === selKey ? { tx, payments } : other[key];
  }, [selKey, tx, payments, other]);

  const patchPayments = useCallback((ms: string, fn: (ps: Payment[]) => Payment[]) => {
    if (ms === selKey) setPayments(fn);
    else setOther((o) => (o[ms] ? { ...o, [ms]: { ...o[ms], payments: fn(o[ms].payments) } } : o));
  }, [selKey]);

  const value = useMemo<Ctx>(() => {
    const cmap = new Map(cats.map((c) => [c.id, c]));
    const smap = new Map(subs.map((s) => [s.id, s]));
    const pmap = new Map(people.map((p) => [p.id, p]));
    return {
      sb, ready, fatal, me, household, isOwner: household.owner_id === me.id,
      people, cats, subs, goals, goalSaved, bills, payments, tx, sub, isFree, isAdmin, month,
      setMonth, shiftMonth, refresh, run, toast, setPayments, startDay, saveStartDay, homeMonth, monthData, ensureMonth, patchPayments,
      catOf: (id) => (id && cmap.get(id)) || NOCAT,
      subOf: (id) => (id ? smap.get(id) : undefined),
      personOf: (id) => (id ? pmap.get(id) : undefined),
      goalCat: cats.find((c) => c.is_goals),
    };
  }, [sb, ready, fatal, me, household, people, cats, subs, goals, goalSaved, bills, payments, tx, sub, isFree, isAdmin, month, setMonth, shiftMonth, refresh, run, toast, startDay, saveStartDay, homeMonth, monthData, ensureMonth, patchPayments]);

  return (
    <C.Provider value={value}>
      {children}
      {toastS && (
        <div className="toast" role="status">
          <span>{toastS.msg}</span>
          {toastS.undo && (
            <button
              onClick={async () => {
                const u = toastS.undo!;
                setToastS(null);
                await u();
                await refresh();
              }}
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </C.Provider>
  );
}

/** Id da casa atual (para inserts). */
export function useHouseholdId() {
  return useFin().household.id;
}
