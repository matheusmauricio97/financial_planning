'use client';
import { useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
import { GoalForm, TxForm } from '@/components/finance/forms';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading, Ring } from '@/components/finance/ui';
import { brl0, MESES, pDate } from '@/lib/format';

export default function Metas() {
  const { ready, goals, goalSaved } = useFin();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);
  if (!ready) return <Loading />;
  const tot = goals.reduce((s, g) => s + g.target, 0);
  const sv = goals.reduce((s, g) => s + (goalSaved[g.id] ?? 0), 0);
  const now = new Date();
  return (
    <>
      <PageSections page="metas" title="Metas" sections={[
        { id: 'total', name: 'Total guardado', desc: 'Soma de todas as metas', size: 'half', node: (
      <section className="card">
        <div className="row">
          <div className="sp"><div className="mut">Guardado nas metas</div><div className="big" style={{ fontSize: 40 }}>{brl0(sv)}</div><div className="mut">de {brl0(tot)} no total</div></div>
          <Ring p={tot ? sv / tot : 0} color="currentColor" size={86} />
        </div>
      </section>
        ) },
        { id: 'lista', name: 'Suas metas', desc: 'Cada meta, quanto falta e quanto guardar por mês', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Suas metas</h2><button className="plus" onClick={() => setSheet(<GoalForm onClose={close} />)} aria-label="Nova meta">+</button></div>
        {goals.length ? goals.map((g) => {
          const d = pDate(g.due_month), saved = goalSaved[g.id] ?? 0;
          const months = (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
          const need = Math.max(0, g.target - saved), per = months > 0 ? need / months : need;
          return (
            <div className="li" key={g.id}>
              <Ring p={saved / g.target} color={g.color} size={62} />
              <button className="t" onClick={() => setSheet(<GoalForm goal={g} onClose={close} />)}>
                <div>{g.name}</div>
                <div>{brl0(saved)} de {brl0(g.target)} · até {MESES[d.getMonth()].slice(0, 3)}/{d.getFullYear()}</div>
                <div>{need ? `guarde ${brl0(Math.ceil(per))}/mês` : 'meta batida! 🎉'}</div>
              </button>
              <button className="tag" style={{ padding: '10px 12px' }} onClick={() => setSheet(<TxForm preset={{ type: 'out', toGoal: g.id }} onClose={close} />)}>+ Guardar</button>
            </div>
          );
        }) : <p className="empty">Crie sua primeira meta, como uma reserva de emergência.</p>}
      </section>
        ) },
      ]} />
      <p className="note w">Guardar numa meta cria um lançamento na categoria Metas. Lançamentos futuros só contam quando chega a data.</p>
      {sheet}
    </>
  );
}
