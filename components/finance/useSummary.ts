'use client';
import { useMemo } from 'react';
import { monthStart } from '@/lib/format';
import { useFin, type MonthData } from './FinanceProvider';
import type { BillView } from './ui';

export type Breakdown = { id: string; total: number; subs: { name: string; total: number }[]; noSub: number }[];

/** Totais do mês selecionado: ganhos, gastos, contas, por categoria/subcategoria e por pessoa. */
export function useSummary(at?: { y: number; m: number; data?: MonthData }) {
  const fin = useFin();
  const { bills, people, subOf, goals } = fin;
  const month = at ?? fin.month;
  const tx = at ? at.data?.tx ?? [] : fin.tx;
  const payments = at ? at.data?.payments ?? [] : fin.payments;
  return useMemo(() => {
    const ms = monthStart(month.y, month.m);
    const paid = new Map(payments.map((p) => [p.bill_id, p.amount]));
    // Mostra contas ativas criadas até este mês, e qualquer conta que tenha sido paga neste mês (histórico)
    const ym = month.y * 12 + month.m;
    const visible = bills.filter((b) => {
      const c = new Date(b.created_at);
      return paid.has(b.id) || (b.active && c.getFullYear() * 12 + c.getMonth() <= ym);
    });
    const billViews: BillView[] = visible.map((b) => ({ ...b, isPaid: paid.has(b.id), paidAmount: paid.get(b.id) ?? b.amount, month: ms }));
    const inc = tx.filter((t) => t.type === 'in');
    const out = tx.filter((t) => t.type === 'out');
    const ti = inc.reduce((s, t) => s + t.amount, 0);
    const to = out.reduce((s, t) => s + t.amount, 0);
    const tb = billViews.reduce((s, b) => s + (b.isPaid ? b.paidAmount : b.amount), 0);
    const paidTotal = billViews.filter((b) => b.isPaid).reduce((s, b) => s + b.paidAmount, 0);

    const goalName = (id: string | null) => goals.find((g) => g.id === id)?.name;
    const build = (items: { cat: string | null; sub: string | null; goal: string | null; v: number }[]): Breakdown => {
      const m = new Map<string, { total: number; subs: Map<string, number> }>();
      items.forEach(({ cat, sub, goal, v }) => {
        const k = cat ?? '';
        const e = m.get(k) ?? { total: 0, subs: new Map() };
        e.total += v;
        const sn = goalName(goal) ?? subOf(sub)?.name;
        if (sn) e.subs.set(sn, (e.subs.get(sn) ?? 0) + v);
        m.set(k, e);
      });
      return [...m.entries()]
        .map(([id, e]) => {
          const subs = [...e.subs.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
          return { id, total: e.total, subs, noSub: e.total - subs.reduce((s, x) => s + x.total, 0) };
        })
        .sort((a, b) => b.total - a.total);
    };
    const outCats = build([
      ...out.map((t) => ({ cat: t.category_id, sub: t.subcategory_id, goal: t.goal_id, v: t.amount })),
      ...billViews.map((b) => ({ cat: b.category_id, sub: b.subcategory_id, goal: b.goal_id, v: b.isPaid ? b.paidAmount : b.amount })),
    ]);
    const inCats = build(inc.map((t) => ({ cat: t.category_id, sub: t.subcategory_id, goal: t.goal_id, v: t.amount })));

    const perPerson = people.map((p) => ({
      p,
      in: inc.filter((t) => t.person_id === p.id).reduce((s, t) => s + t.amount, 0),
    }));
    return { billViews, ti, to, tb, paidTotal, left: ti - to - tb, outCats, inCats, perPerson, paidCount: billViews.filter((b) => b.isPaid).length };
  }, [tx, bills, payments, people, subOf, goals, month.y, month.m]);
}
