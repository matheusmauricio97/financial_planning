'use client';
import { useMemo } from 'react';
import { pad } from '@/lib/format';
import { useFin } from './FinanceProvider';
import { useSummary } from './useSummary';
import type { BillView } from './ui';
import type { Tx } from '@/lib/types';

export type DayInfo = { bills: BillView[]; tx: Tx[]; overdue: boolean };

/** Agrupa contas (por vencimento) e lançamentos (por data) em cada dia do mês selecionado. */
export function useDayAgenda() {
  const { tx, month } = useFin();
  const S = useSummary();
  return useMemo(() => {
    const last = new Date(month.y, month.m + 1, 0).getDate();
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const days = new Map<string, DayInfo>();
    const get = (k: string) => days.get(k) ?? (days.set(k, { bills: [], tx: [], overdue: false }), days.get(k)!);
    S.billViews.forEach((b) => {
      const k = `${month.y}-${pad(month.m + 1)}-${pad(Math.min(b.due_day, last))}`;
      const d = get(k);
      d.bills.push(b);
      if (!b.isPaid && k < todayKey) d.overdue = true;
    });
    tx.forEach((t) => get(t.date).tx.push(t));
    return { days, todayKey, S };
  }, [tx, month, S]);
}
