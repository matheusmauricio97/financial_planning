'use client';
import { brl0 } from '@/lib/format';
import { useFin } from './FinanceProvider';
import type { Breakdown as B } from './useSummary';

export function BreakdownList({ data, empty }: { data: B; empty: string }) {
  const { catOf } = useFin();
  const mx = data[0]?.total || 1;
  if (!data.length) return <p className="empty">{empty}</p>;
  return (
    <>
      {data.map((r) => {
        const c = catOf(r.id || null);
        return (
          <details className="bd" key={r.id || 'none'}>
            <summary>
              <span className="dot" style={{ background: c.color }} />
              <span className="sp">{c.name}</span>
              <span className="mini" style={{ background: c.color + '33' }}><i style={{ width: `${(r.total / mx) * 100}%`, background: c.color }} /></span>
              <b>{brl0(r.total)}</b>
            </summary>
            {r.subs.map((s) => <div className="sub" key={s.name}><span className="sp">{s.name}</span><span>{brl0(s.total)}</span></div>)}
            {r.subs.length > 0 && r.noSub > 0.004 && <div className="sub mut"><span className="sp">Sem subcategoria</span><span>{brl0(r.noSub)}</span></div>}
            {!r.subs.length && <div className="sub mut">Nenhuma subcategoria lançada</div>}
          </details>
        );
      })}
    </>
  );
}
