'use client';
import { useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
import { useFin } from '@/components/finance/FinanceProvider';
import { BillForm, TxForm } from '@/components/finance/forms';
import { BillRow, Loading, MonthNav, TxRow } from '@/components/finance/ui';
import { useBillToggle } from '@/components/finance/useBillToggle';
import { useDayAgenda } from '@/components/finance/useDayAgenda';
import { useTasks } from '@/components/tasks/TasksProvider';
import { TaskForm, TaskRow } from '@/components/tasks/ui';
import { brl0, DIAS, MESES, pad } from '@/lib/format';

const WK = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export default function Calendario() {
  const { ready, month } = useFin();
  const { days, todayKey } = useDayAgenda();
  const { tasks } = useTasks();
  const toggle = useBillToggle();
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  if (!ready) return <Loading />;

  const first = new Date(month.y, month.m, 1);
  const lead = (first.getDay() + 6) % 7; // semana começa na segunda
  const last = new Date(month.y, month.m + 1, 0).getDate();
  const key = (d: number) => `${month.y}-${pad(month.m + 1)}-${pad(d)}`;
  const selKey = sel && sel.startsWith(`${month.y}-${pad(month.m + 1)}`) ? sel : todayKey.startsWith(`${month.y}-${pad(month.m + 1)}`) ? todayKey : key(1);
  const info = days.get(selKey);
  const selDate = new Date(Number(selKey.slice(0, 4)), Number(selKey.slice(5, 7)) - 1, Number(selKey.slice(8)));
  const close = () => setSheet(null);

  return (
    <>
      <MonthNav />
      <PageSections page="calendario" title="o Calendário" sections={[
        { id: 'mes', name: 'Calendário do mês', desc: 'Dias com contas, ganhos, gastos e tarefas', size: 'half', node: (
      <section className="card cal">
        <div className="calgrid">
          {WK.map((w) => <span key={w} className="wk">{w}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
          {Array.from({ length: last }, (_, i) => {
            const d = i + 1, k = key(d), di = days.get(k);
            const hasIn = di?.tx.some((t) => t.type === 'in'), hasOut = di?.tx.some((t) => t.type === 'out');
            const pend = !!di?.bills.some((b) => !b.isPaid), paid = !!di?.bills.length && !pend;
            return (
              <button key={k} className={`day ${k === selKey ? 'sel' : ''} ${k === todayKey ? 'today' : ''}`} onClick={() => setSel(k)} aria-label={`Dia ${d}`}>
                <span className="dn">{d}</span>
                <span className="dots">
                  {pend && <i style={{ background: di!.overdue ? 'var(--red)' : '#4f8bdc' }} />}
                  {paid && <i style={{ background: '#8aab7b' }} />}
                  {hasIn && <i style={{ background: 'var(--green)' }} />}
                  {hasOut && <i style={{ background: '#e0b13c' }} />}
                  {tasks.some((t) => t.due_date === k) && <i style={{ background: '#6650d0' }} />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="legend" style={{ marginTop: 14 }}>
          <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: '#4f8bdc' }} />Conta a pagar</span>
          <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--red)' }} />Atrasada</span>
          <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: '#8aab7b' }} />Paga</span>
          <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--green)' }} />Ganho</span>
          <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: '#e0b13c' }} />Gasto</span>
          <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: '#6650d0' }} />Tarefa</span>
        </div>
      </section>

        ) },
        { id: 'dia', name: 'Dia escolhido', desc: 'Tudo do dia tocado no calendário', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>{DIAS[selDate.getDay()]}., {selDate.getDate()} de {MESES[selDate.getMonth()]}</h2></div>
        {info?.bills.map((b) => <BillRow key={b.id} b={b} onToggle={() => toggle(b)} onEdit={() => setSheet(<BillForm bill={b} onClose={close} />)} />)}
        {info?.tx.map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />)}
        {tasks.filter((t) => t.due_date === selKey).map((t) => <TaskRow key={t.id} t={t} onEdit={() => setSheet(<TaskForm task={t} onClose={close} />)} />)}
        {!info?.bills.length && !info?.tx.length && !tasks.some((t) => t.due_date === selKey) && <p className="empty">Nada neste dia.</p>}
        <button className="ghost" onClick={() => setSheet(<TaskForm date={selKey} onClose={close} />)}>+ Tarefa neste dia</button>
        {info && (info.tx.length > 0) && (
          <p className="mut" style={{ fontSize: 14, marginBottom: 0 }}>
            Entrou {brl0(info.tx.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0))} · saiu {brl0(info.tx.filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0))}
          </p>
        )}
        <p className="note" style={{ textAlign: 'left', marginTop: 10 }}>Em breve: compromissos e sua agenda do Google aparecem aqui também.</p>
      </section>
        ) },
      ]} />
      {sheet}
    </>
  );
}
