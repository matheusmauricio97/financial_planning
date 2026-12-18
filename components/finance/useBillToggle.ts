'use client';
import { monthStart } from '@/lib/format';
import { useFin } from './FinanceProvider';
import type { BillView } from './ui';

/** Marca/desmarca conta como paga. A tela muda na hora; se o banco recusar, volta como estava. */
export function useBillToggle() {
  const { sb, household, month, run, setPayments } = useFin();
  return (b: BillView) => {
    const m = monthStart(month.y, month.m);
    if (b.isPaid) {
      setPayments((ps) => ps.filter((p) => p.bill_id !== b.id));
      return run(sb.from('bill_payments').delete().eq('bill_id', b.id).eq('month', m));
    }
    setPayments((ps) => [...ps, { bill_id: b.id, month: m, amount: b.amount }]);
    return run(sb.from('bill_payments').insert({ bill_id: b.id, household_id: household.id, month: m, amount: b.amount }));
  };
}
