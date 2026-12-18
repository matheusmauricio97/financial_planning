'use client';
import { useState } from 'react';
import { BreakdownList } from '@/components/finance/Breakdown';
import { useFin } from '@/components/finance/FinanceProvider';
import { TxForm, type TxPreset } from '@/components/finance/forms';
import { Loading, MonthNav, TxRow } from '@/components/finance/ui';
import { useSummary } from '@/components/finance/useSummary';
import { brl0 } from '@/lib/format';

export default function Lancamentos() {
  const { ready, tx, people, goals } = useFin();
  const S = useSummary();
  const [filter, setFilter] = useState<string>('all');
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);
  const open = (p?: TxPreset) => setSheet(<TxForm preset={p} onClose={close} />);
  if (!ready) return <Loading />;

  const list = tx.filter((t) => filter === 'all' || (filter === 'in' ? t.type === 'in' : filter === 'out' ? t.type === 'out' : t.person_id === filter));
  const filters = [{ id: 'all', n: 'Todos' }, { id: 'in', n: 'Receitas' }, { id: 'out', n: 'Gastos' }, ...(people.length > 1 ? people.map((p) => ({ id: p.id, n: p.name })) : [])];

  return (
    <>
      <MonthNav />
      <div className="tiles w" style={{ margin: 0 }}>
        <div className="tile"><span>Entrou</span><b>{brl0(S.ti)}</b></div>
        <div className="tile"><span>Saiu (com contas)</span><b>{brl0(S.to + S.tb)}</b></div>
        <div className="tile"><span>Sobra</span><b>{brl0(S.left)}</b></div>
        <div className="tile"><span>Lançamentos</span><b>{tx.length}</b></div>
      </div>
      <div className="row w" style={{ gap: 10 }}>
        <button className="go" style={{ margin: 0 }} onClick={() => open({ type: 'out' })}>− Gasto</button>
        <button className="go lime" style={{ margin: 0 }} onClick={() => open({ type: 'in' })}>+ Receita</button>
      </div>
      {goals.length > 0 && <button className="ghost w" style={{ margin: 0, border: '1.5px solid var(--line)' }} onClick={() => open({ type: 'out', toGoal: 'first' })}>◎ Guardar dinheiro numa meta</button>}

      <section className="card">
        <div className="hd"><h2>Lançamentos</h2><span className="mut">{list.length}</span></div>
        <div className="chips">{filters.map((f) => <button key={f.id} className={f.id === filter ? 'on' : ''} onClick={() => setFilter(f.id)}>{f.n}</button>)}</div>
        {list.length ? list.map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />) : <p className="empty">Nenhum lançamento aqui.</p>}
      </section>

      <div className="col">
        <section className="card"><div className="hd"><h2>Para onde foi</h2></div><BreakdownList data={S.outCats} empty="Sem gastos neste mês." /></section>
        <section className="card"><div className="hd"><h2>De onde veio</h2></div><BreakdownList data={S.inCats} empty="Sem receitas neste mês." /></section>
        <p className="note">Toque numa categoria para ver as subcategorias.</p>
      </div>
      {sheet}
    </>
  );
}
