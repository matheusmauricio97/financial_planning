'use client';
import { useFin } from './FinanceProvider';
import type { BillView } from './ui';

/** Marca/desmarca conta como paga no mês dela. A tela muda na hora; se o banco recusar, volta como estava. */
export function useBillToggle() {
  const { sb, household, run, patchPayments } = useFin();
  return (b: BillView) => {
    const m = b.month;
    if (b.isPaid) {
      patchPayments(m, (ps) => ps.filter((p) => p.bill_id !== b.id));
      return run(sb.from('bill_payments').delete().eq('bill_id', b.id).eq('month', m));
    }
    patchPayments(m, (ps) => [...ps, { bill_id: b.id, month: m, amount: b.amount }]);
    return run(sb.from('bill_payments').insert({ bill_id: b.id, household_id: household.id, month: m, amount: b.amount }));
  };
}
