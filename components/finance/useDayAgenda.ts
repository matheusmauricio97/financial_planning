'use client';
import { useEffect, useMemo } from 'react';
import { pad } from '@/lib/format';
import { useFin } from './FinanceProvider';
import { useSummary } from './useSummary';
import type { BillView } from './ui';
import type { Tx } from '@/lib/types';

export type DayInfo = { bills: BillView[]; tx: Tx[]; overdue: boolean };

/** Dados de um mês qualquer (o selecionado vem pronto; os outros carregam sob demanda). */
export function useMonthData(y: number, m: number) {
  const { monthData, ensureMonth, ready } = useFin();
  const data = monthData(y, m);
  useEffect(() => { if (ready && !data) ensureMonth(y, m); }, [ready, data, y, m, ensureMonth]);
  return data;
}

/**
 * Agrupa contas (por vencimento) e lançamentos (por data) em cada dia de um mês.
 * Sem argumentos usa o mês selecionado nas Finanças; com (y, m) usa aquele mês.
 */
export function useDayAgenda(y?: number, m?: number) {
  const fin = useFin();
  const yy = y ?? fin.month.y, mm = m ?? fin.month.m;
  const custom = y != null && m != null;
  const data = useMonthData(yy, mm);
  const S = useSummary(custom ? { y: yy, m: mm, data } : undefined);
  const tx = custom ? data?.tx ?? [] : fin.tx;
  return useMemo(() => {
    const last = new Date(yy, mm + 1, 0).getDate();
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const days = new Map<string, DayInfo>();
    const get = (k: string) => days.get(k) ?? (days.set(k, { bills: [], tx: [], overdue: false }), days.get(k)!);
    S.billViews.forEach((b) => {
      const k = `${yy}-${pad(mm + 1)}-${pad(Math.min(b.due_day, last))}`;
      const d = get(k);
      d.bills.push(b);
      if (!b.isPaid && k < todayKey) d.overdue = true;
    });
    tx.forEach((t) => get(t.date).tx.push(t));
    return { days, todayKey, S, loaded: Boolean(data) };
  }, [tx, yy, mm, S, data]);
}

/** Agenda do mês de hoje (para "Agenda de hoje", "Esta semana" e finanças do dia). */
export function useTodayAgenda() {
  const now = new Date();
  return useDayAgenda(now.getFullYear(), now.getMonth());
}
