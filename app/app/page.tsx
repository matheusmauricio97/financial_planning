'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { BillForm, TxForm } from '@/components/finance/forms';
import { BillRow, Loading, TxRow } from '@/components/finance/ui';
import { useBillToggle } from '@/components/finance/useBillToggle';
import { useDayAgenda } from '@/components/finance/useDayAgenda';
import { brl, brl0, MESES } from '@/lib/format';

const WEEK = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

export default function Hoje() {
  const { ready, month, setMonth, people, me } = useFin();
  const { days, todayKey, S } = useDayAgenda();
  const toggle = useBillToggle();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const now = new Date();
  // "Hoje" sempre olha para o mês atual
  useEffect(() => { setMonth(now.getFullYear(), now.getMonth()); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready || month.m !== now.getMonth() || month.y !== now.getFullYear()) return <Loading />;

  const h = now.getHours();
  const hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const myName = people.find((p) => p.user_id === me.id)?.name;
  const today = days.get(todayKey);
  const overdue = S.billViews.filter((b) => !b.isPaid && Math.min(b.due_day, new Date(month.y, month.m + 1, 0).getDate()) < now.getDate());
  const next = S.billViews.filter((b) => !b.isPaid && b.due_day > now.getDate()).slice(0, 3);
  const close = () => setSheet(null);

  return (
    <>
      <section className="card w hero">
        <div className="mut">{hi}{myName ? `, ${myName}` : ''}</div>
        <h2 className="heroday">{WEEK[now.getDay()]}</h2>
        <div className="mut">{now.getDate()} de {MESES[now.getMonth()]}</div>
      </section>

      <section className="card">
        <div className="hd"><h2>Finanças</h2><Link href="/app/financas" className="tag" style={{ padding: '8px 12px' }}>Abrir →</Link></div>
        <div className="mut">Sobra em {MESES[month.m]}</div>
        <div className="big" style={S.left < 0 ? { color: 'var(--red)' } : undefined}>{brl(S.left)}</div>
        <div className="mut" style={{ marginTop: 6 }}>Entrou {brl0(S.ti)} · saiu {brl0(S.to + S.tb)}</div>
        <div className="row" style={{ gap: 10, marginTop: 16 }}>
          <button className="go" style={{ margin: 0 }} onClick={() => setSheet(<TxForm preset={{ type: 'out' }} onClose={close} />)}>− Gasto</button>
          <button className="go lime" style={{ margin: 0 }} onClick={() => setSheet(<TxForm preset={{ type: 'in' }} onClose={close} />)}>+ Receita</button>
        </div>
      </section>

      <section className="card">
        <div className="hd"><h2>Agenda de hoje</h2><Link href="/app/calendario" className="tag" style={{ padding: '8px 12px' }}>Calendário →</Link></div>
        {overdue.length > 0 && <div className="err">{overdue.length} {overdue.length === 1 ? 'conta atrasada' : 'contas atrasadas'}: {overdue.map((b) => b.name).join(', ')}</div>}
        {today?.bills.length ? today.bills.map((b) => <BillRow key={b.id} b={b} onToggle={() => toggle(b)} onEdit={() => setSheet(<BillForm bill={b} onClose={close} />)} />) : null}
        {today?.tx.length ? today.tx.map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />) : null}
        {!today?.bills.length && !today?.tx.length && <p className="empty">Nada para hoje.{next.length ? ` Próxima conta: ${next[0].name}, dia ${next[0].due_day}.` : ''}</p>}
        <p className="note" style={{ textAlign: 'left', marginTop: 8 }}>Em breve: suas tarefas e compromissos também aparecem aqui.</p>
      </section>

      <section className="card soon">
        <div className="hd"><h2>Tarefas</h2><span className="tag">Em breve</span></div>
        <p className="mut" style={{ margin: 0 }}>Listas do dia, rotina e lembretes, ligados ao calendário e às suas contas.</p>
        <Link href="/app/tarefas" className="ghost">Ver o que vem por aí</Link>
      </section>
      {sheet}
    </>
  );
}

