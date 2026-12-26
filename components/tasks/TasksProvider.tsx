'use client';
import { createContext, useCallback, useRef, useContext, useEffect, useMemo, useState } from 'react';
import type { PostgrestError } from '@supabase/supabase-js';
import { friendlyDbError, useFin } from '@/components/finance/FinanceProvider';
import { addDays, todayIso } from '@/lib/format';
import type { ListItem, RoutineCheck, RoutineItem, Task, TaskList } from '@/lib/types';

type Ctx = {
  ready: boolean;
  missing: boolean; // tabelas ainda não criadas (falta a migração 0006)
  tasks: Task[];
  routine: RoutineItem[];
  checks: RoutineCheck[];
  lists: TaskList[];
  items: ListItem[];
  refresh: () => Promise<void>;
  /** Executa no banco; em caso de erro avisa e recarrega (desfaz o que foi mostrado antes). */
  exec: (op: PromiseLike<{ error: PostgrestError | null }>, okMsg?: string) => Promise<boolean>;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  setChecks: React.Dispatch<React.SetStateAction<RoutineCheck[]>>;
  setItems: React.Dispatch<React.SetStateAction<ListItem[]>>;
  routineFor: (date: string) => RoutineItem[];
  isChecked: (itemId: string, date: string) => boolean;
  itemDone: (it: ListItem, list: TaskList) => boolean;
};
const C = createContext<Ctx | null>(null);
export const useTasks = () => {
  const c = useContext(C);
  if (!c) throw new Error('useTasks fora do TasksProvider');
  return c;
};

const TASK_COLS = 'id,title,notes,due_date,due_time,priority,person_id,done_at';

export function TasksProvider({ children }: { children: React.ReactNode }) {
  const { sb, household, toast } = useFin();
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [routine, setRoutine] = useState<RoutineItem[]>([]);
  const [checks, setChecks] = useState<RoutineCheck[]>([]);
  const [lists, setLists] = useState<TaskList[]>([]);
  const [items, setItems] = useState<ListItem[]>([]);

  // Conta as alterações feitas: se o usuário mexeu de novo enquanto buscávamos os dados,
  // descartamos essa resposta (já atrasada) e esperamos a próxima, para nada "desmarcar sozinho".
  const muts = useRef(0);
  const refresh = useCallback(async () => {
    const h = household.id;
    if (!h) return;
    const seen = muts.current;
    const since = addDays(todayIso(), -45);
    const [t, r, c, l, i] = await Promise.all([
      sb.from('tasks').select(TASK_COLS).eq('household_id', h).or(`done_at.is.null,due_date.gte.${since}`)
        .order('due_date', { ascending: true, nullsFirst: false }).order('due_time', { ascending: true, nullsFirst: true }),
      sb.from('routine_items').select('id,title,note,time,weekdays,sort').eq('household_id', h).eq('active', true).order('time', { ascending: true, nullsFirst: true }).order('sort'),
      sb.from('routine_checks').select('item_id,date').eq('household_id', h).gte('date', since),
      sb.from('lists').select('id,name,kind,color,daily_reset,sort').eq('household_id', h).order('sort').order('created_at'),
      sb.from('list_items').select('id,list_id,text,done_on,sort').eq('household_id', h).order('sort').order('created_at'),
    ]);
    if (muts.current !== seen) return;
    const err = [t, r, c, l, i].find((x) => x.error)?.error;
    if (err) {
      const m = err.message.toLowerCase();
      if (m.includes('does not exist') || m.includes('schema cache') || m.includes('could not find')) setMissing(true);
      else toast(friendlyDbError(err));
    } else {
      setMissing(false);
      setTasks((t.data ?? []) as Task[]);
      setRoutine(((r.data ?? []) as RoutineItem[]).map((x) => ({ ...x, weekdays: (x.weekdays ?? []).map(Number) })));
      setChecks((c.data ?? []) as RoutineCheck[]);
      setLists((l.data ?? []) as TaskList[]);
      setItems((i.data ?? []) as ListItem[]);
    }
    setReady(true);
  }, [sb, household.id, toast]);

  useEffect(() => { refresh(); }, [refresh]);

  const exec = useCallback<Ctx['exec']>(async (op, okMsg) => {
    const n = ++muts.current;
    const { error } = await op;
    if (n !== muts.current && !error) { if (okMsg) toast(okMsg); return true; } // a alteração mais nova atualiza a tela
    if (error) {
      toast(friendlyDbError(error));
      await refresh();
      return false;
    }
    if (okMsg) toast(okMsg);
    void refresh();
    return true;
  }, [refresh, toast]);

  const value = useMemo<Ctx>(() => {
    const checked = new Set(checks.map((c) => `${c.item_id}|${c.date}`));
    const today = todayIso();
    return {
      ready, missing, tasks, routine, checks, lists, items, refresh, exec, setTasks, setChecks, setItems,
      routineFor: (date) => {
        const wd = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getDay();
        return routine.filter((r) => r.weekdays.includes(wd));
      },
      isChecked: (id, date) => checked.has(`${id}|${date}`),
      itemDone: (it, list) => (list.daily_reset ? it.done_on === today : Boolean(it.done_on)),
    };
  }, [ready, missing, tasks, routine, checks, lists, items, refresh, exec]);

  return <C.Provider value={value}>{children}</C.Provider>;
}
