'use client';
import { useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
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
  const filters = [{ id: 'all', n: 'Todos' }, { id: 'in', n: 'Ganhos' }, { id: 'out', n: 'Gastos' }, ...(people.length > 1 ? people.map((p) => ({ id: p.id, n: p.name })) : [])];

  return (
    <>
      <MonthNav />
      <PageSections page="lancamentos" title="Lançar" sections={[
        { id: 'resumo', name: 'Números do mês', desc: 'Entrou, saiu, sobra e quantidade', size: 'full', node: (
          <div className="tiles" style={{ margin: 0 }}>
            <div className="tile"><span>Entrou</span><b>{brl0(S.ti)}</b></div>
            <div className="tile"><span>Saiu (com contas)</span><b>{brl0(S.to + S.tb)}</b></div>
            <div className="tile"><span>Sobra</span><b>{brl0(S.left)}</b></div>
            <div className="tile"><span>Lançamentos</span><b>{tx.length}</b></div>
          </div>
        ) },
        { id: 'acoes', name: 'Botões de lançar', desc: 'Gasto, ganho e guardar numa meta', size: 'full', node: (
          <div style={{ display: 'grid', gap: 10 }}>
            <div className="row" style={{ gap: 10 }}>
              <button className="go alt" style={{ margin: 0 }} onClick={() => open({ type: 'out' })}>− Gasto</button>
              <button className="go lime" style={{ margin: 0 }} onClick={() => open({ type: 'in' })}>+ Ganho</button>
            </div>
            {goals.length > 0 && <button className="ghost" style={{ margin: 0 }} onClick={() => open({ type: 'out', toGoal: 'first' })}>◎ Guardar dinheiro numa meta</button>}
          </div>
        ) },
        { id: 'lista', name: 'Lançamentos', desc: 'Todos os lançamentos do mês, com filtro', size: 'half', node: (
          <section className="card">
            <div className="hd"><h2>Lançamentos</h2><span className="mut">{list.length}</span></div>
            <div className="chips">{filters.map((f) => <button key={f.id} className={f.id === filter ? 'on' : ''} onClick={() => setFilter(f.id)}>{f.n}</button>)}</div>
            {list.length ? list.map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />) : <p className="empty">Nenhum lançamento aqui.</p>}
          </section>
        ) },
        { id: 'ondefoi', name: 'Para onde foi', desc: 'Gastos por categoria e subcategoria', size: 'half', node: (
          <section className="card"><div className="hd"><h2>Para onde foi</h2></div><BreakdownList data={S.outCats} empty="Sem gastos neste mês." /></section>
        ) },
        { id: 'deonde', name: 'De onde veio', desc: 'Ganhos por categoria e subcategoria', size: 'half', node: (
          <section className="card"><div className="hd"><h2>De onde veio</h2></div><BreakdownList data={S.inCats} empty="Sem ganhos neste mês." /></section>
        ) },
      ]} />
      {sheet}
    </>
  );
}
