'use client';
import { monthStart } from '@/lib/format';
import { useFin } from './FinanceProvider';
import type { BillView } from './ui';

export function useBillToggle() {
  const { sb, household, month, run } = useFin();
  return (b: BillView) => {
    const m = monthStart(month.y, month.m);
    return b.isPaid
      ? run(sb.from('bill_payments').delete().eq('bill_id', b.id).eq('month', m))
      : run(sb.from('bill_payments').insert({ bill_id: b.id, household_id: household.id, month: m, amount: b.amount }));
  };
}
