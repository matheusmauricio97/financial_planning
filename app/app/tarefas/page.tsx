'use client';
import Link from 'next/link';
import { PageSections } from '@/components/layout/PageSections';
import { useEffect, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading } from '@/components/finance/ui';
import { useDayAgenda } from '@/components/finance/useDayAgenda';
import { useTasks } from '@/components/tasks/TasksProvider';
import { FinDay, finSummary, WD, dayLabel, listIcon, listProgress, ListSheet, ListForm, MissingTables, QuickAdd, RoutineForm, RoutineRow, TaskForm, TaskRow } from '@/components/tasks/ui';
import { addDays, brl0, DIAS, hm, MESES, pDate, todayIso } from '@/lib/format';
import type { RoutineItem, Task, TaskList } from '@/lib/types';

type Row = { k: string; time: string; node: React.ReactNode; done: boolean };

export default function Agenda() {
  const { ready: finReady } = useFin();
  const { ready, missing, tasks, lists, items, itemDone, routineFor, isChecked } = useTasks();

  const [mode, setMode] = useState<'dia' | 'semana'>('dia');
  const [date, setDate] = useState(todayIso());
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [showFin, setShowFin] = useState(true);
  useEffect(() => { try { setShowFin(localStorage.getItem('tasks-show-fin') !== '0'); } catch {} }, []);
  const flipFin = () => { const v = !showFin; setShowFin(v); try { localStorage.setItem('tasks-show-fin', v ? '1' : '0'); } catch {} };
  const close = () => setSheet(null);
  const today = todayIso();

  // Finanças do mês da data escolhida (carregadas à parte; não muda o mês aberto nas Finanças)
  const dsel = pDate(date);
  const { days } = useDayAgenda(dsel.getFullYear(), dsel.getMonth());

  if (!ready || !finReady) return <Loading />;
  if (missing) return <MissingTables />;

  const editTask = (t: Task) => setSheet(<TaskForm task={t} onClose={close} />);
  const editRoutine = (r: RoutineItem) => setSheet(<RoutineForm item={r} onClose={close} />);
  const openList = (l: TaskList) => setSheet(<ListSheet list={l} onClose={close} onEdit={() => setSheet(<ListForm list={l} onClose={close} />)} />);

  // Tudo do dia: tarefas + rotina + contas que vencem, por horário
  const dayRows = (ds: string): Row[] => {
    const rows: Row[] = [];
    tasks.filter((t) => t.due_date === ds).forEach((t) => rows.push({ k: `t${t.id}`, time: hm(t.due_time) || '99', done: !!t.done_at, node: <TaskRow key={t.id} t={t} onEdit={() => editTask(t)} /> }));
    routineFor(ds).forEach((r) => rows.push({ k: `r${r.id}`, time: hm(r.time) || '98', done: isChecked(r.id, ds), node: (
      <div className="tagged" key={r.id}><RoutineRow r={r} date={ds} onEdit={() => editRoutine(r)} canCheck={ds <= today} /><span className="kind">rotina</span></div>
    ) }));
    return rows.sort((a, b) => a.time.localeCompare(b.time));
  };

  const rows = dayRows(date);
  // Finanças do dia (só quando o mês carregado nas Finanças é o da data)
  const finFor = (ds: string) => {
    const sameMonth = ds.slice(0, 7) === date.slice(0, 7);
    return sameMonth ? { bills: days.get(ds)?.bills ?? [], tx: days.get(ds)?.tx ?? [] } : { bills: [], tx: [] };
  };
  const fin = finFor(date);
  const doneN = rows.filter((r) => r.done).length;
  const late = tasks.filter((t) => !t.done_at && t.due_date && t.due_date < today);
  const next7 = tasks.filter((t) => !t.done_at && t.due_date && t.due_date > date && t.due_date <= addDays(date, 7));
  const noDate = tasks.filter((t) => !t.due_date && !t.done_at);
  const d = pDate(date);
  const weekStart = addDays(date, -((d.getDay() + 6) % 7));

  return (
    <>
      <div className="seg w">
        <button className={mode === 'dia' ? 'on' : ''} onClick={() => setMode('dia')}>Dia</button>
        <button className={mode === 'semana' ? 'on' : ''} onClick={() => setMode('semana')}>Semana</button>
      </div>
      <div className="month w datenav">
        <button className="rb" onClick={() => setDate(addDays(date, mode === 'dia' ? -1 : -7))} aria-label="Anterior">‹</button>
        <label className="datepick" title="Escolher uma data">
          <h2>{mode === 'dia' ? `${DIAS[d.getDay()].replace(/^./, (c) => c.toUpperCase())}, ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}` : `${pDate(weekStart).getDate()} – ${pDate(addDays(weekStart, 6)).getDate()} ${MESES[pDate(addDays(weekStart, 6)).getMonth()].slice(0, 3)}`}</h2>
          <span className="caretdn" aria-hidden="true">▾</span>
          <input type="date" value={date} aria-label="Escolher data" onChange={(e) => e.target.value && setDate(e.target.value)}
            onClick={(e) => { try { (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); } catch {} }} />
        </label>
        <button className="rb" onClick={() => setDate(addDays(date, mode === 'dia' ? 1 : 7))} aria-label="Próximo">›</button>
        {date !== today && <button className="tag" style={{ padding: '10px 14px' }} onClick={() => setDate(today)}>Hoje</button>}
        <button className="plus" onClick={() => setSheet(<TaskForm date={date} onClose={close} />)} aria-label="Nova tarefa">+</button>
      </div>

      {mode === 'dia' && (
        <div className="wstrip w" role="tablist" aria-label="Dias da semana">
          {Array.from({ length: 7 }, (_, i) => {
            const ds = addDays(weekStart, i), dd = pDate(ds);
            const hasTask = tasks.some((t) => t.due_date === ds && !t.done_at) || routineFor(ds).some((r) => !isChecked(r.id, ds));
            const f = finFor(ds), hasFin = f.bills.length + f.tx.length > 0;
            return (
              <button key={ds} role="tab" aria-selected={ds === date} className={`wsd ${ds === date ? 'sel' : ''} ${ds === today ? 'today' : ''}`} onClick={() => setDate(ds)}>
                <span className="wk">{WD[dd.getDay()]}</span>
                <span className="dn">{dd.getDate()}</span>
                <span className="dots">{hasTask && <i style={{ background: '#6650d0' }} />}{hasFin && <i style={{ background: '#e0b13c' }} />}</span>
              </button>
            );
          })}
        </div>
      )}

      <PageSections page="tarefas" title="a Agenda" sections={[
        { id: 'listas', name: 'Listas', desc: 'Atalhos para suas listas', size: 'full', node: lists.length > 0 && (
          <div className="lcards">
          {lists.slice(0, 6).map((l) => {
            const p = listProgress(l, items, (i) => itemDone(i, l));
            return (
              <button key={l.id} className="lcard" style={{ background: `linear-gradient(160deg, ${l.color}33, var(--card) 70%)` }} onClick={() => openList(l)}>
                <span className="lico" style={{ background: l.color + '55' }}>{listIcon(l)}</span>
                <b>{l.name}</b><span className="mut">{p.text}</span>
                <span className="lbar"><i style={{ width: `${p.total ? (p.n / p.total) * 100 : 0}%`, background: l.color }} /></span>
              </button>
            );
          })}
          <Link href="/app/tarefas/listas" className="lcard more"><span className="lico">＋</span><b>Listas</b><span className="mut">Ver todas</span></Link>
        </div>
        ) },
        { id: 'agenda', name: 'Agenda do dia / da semana', desc: 'Tarefas, rotina e finanças do dia (ou a semana inteira)', size: 'half', node: mode === 'dia' ? (
          <section className="card">
            <div className="hd"><h2>{date === today ? 'Agenda de hoje' : `Agenda de ${dayLabel(date).toLowerCase()}`}</h2><span className="mut">{doneN}/{rows.length} feitas</span></div>
            <QuickAdd date={date} />
            {showFin && <FinDay bills={fin.bills} tx={fin.tx} date={date} />}
            <div style={{ marginTop: 10 }}>{rows.length ? rows.map((r) => <div key={r.k}>{r.node}</div>) : <p className="empty">Nenhuma tarefa para este dia ainda.</p>}</div>
            <button className="tag finswitch" onClick={flipFin}>{showFin ? '✓ Mostrando finanças do dia' : 'Mostrar finanças do dia'}</button>
          </section>
        ) : (
        <section className="card">
          {Array.from({ length: 7 }, (_, i) => {
            const ds = addDays(weekStart, i), r = dayRows(ds), dn = r.filter((x) => x.done).length;
            return (
              <div key={ds} className="wday">
                <button className="wdayhd" onClick={() => { setDate(ds); setMode('dia'); }}>
                  <b className={ds === today ? 'todaypill' : ''}>{dayLabel(ds)}</b>
                  <span className="mut">{r.length ? `${dn}/${r.length}` : 'livre'}</span>
                  <span className="mut">›</span>
                </button>
                {r.filter((x) => x.k.startsWith('t')).map((x) => <div key={x.k}>{x.node}</div>)}
                {(() => {
                  const f = finFor(ds), s = finSummary(f.bills, f.tx), nr = r.filter((x) => x.k.startsWith('r')).length;
                  const bits = [nr ? `${nr} da rotina` : '', showFin && s.inV ? `receber ${brl0(s.inV)}` : '', showFin && s.outV ? `pagar ${brl0(s.outV)}` : ''].filter(Boolean);
                  return bits.length ? <p className="mut" style={{ fontSize: 14, margin: '2px 0 8px' }}>{bits.join(' · ')}</p> : null;
                })()}
              </div>
            );
          })}
        </section>
        ) },
        { id: 'pendencias', name: 'Pendências', desc: 'Tarefas atrasadas', size: 'half', node: (
            <section className="card">
              <div className="hd"><h2>Pendências</h2><span className="mut">{late.length}</span></div>
              {late.length ? late.map((t) => <TaskRow key={t.id} t={t} showDate onEdit={() => editTask(t)} />) : <p className="empty">Nenhuma tarefa atrasada.</p>}
            </section>
        ) },
        { id: 'proximos', name: 'Próximos 7 dias', desc: 'O que vem por aí', size: 'half', node: (
            <section className="card">
              <div className="hd"><h2>Próximos 7 dias</h2><span className="mut">{next7.length}</span></div>
              {next7.length ? next7.map((t) => <TaskRow key={t.id} t={t} showDate onEdit={() => editTask(t)} />) : <p className="empty">Nada marcado para os próximos dias.</p>}
            </section>
        ) },
        { id: 'semdata', name: 'Sem data', desc: 'Ideias e coisas para fazer “um dia”', size: 'half', node: (
            <section className="card">
              <div className="hd"><h2>Sem data</h2><span className="mut">{noDate.length}</span><button className="plus" onClick={() => setSheet(<TaskForm date={null} onClose={close} />)} aria-label="Nova tarefa sem data">+</button></div>
              {noDate.length ? noDate.map((t) => <TaskRow key={t.id} t={t} onEdit={() => editTask(t)} />) : <p className="empty">Ideias e coisas para fazer “um dia” ficam aqui.</p>}
            </section>
        ) },
      ]} />
      <p className="note w">Toque no círculo para marcar. O botão de três pontos edita, muda o dia ou exclui.</p>
      {sheet}
    </>
  );
}
