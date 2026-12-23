'use client';
import { useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
import { Loading, Ring } from '@/components/finance/ui';
import { useTasks } from '@/components/tasks/TasksProvider';
import { MissingTables, RoutineForm, RoutineRow, WD } from '@/components/tasks/ui';
import { addDays, todayIso } from '@/lib/format';
import type { RoutineItem } from '@/lib/types';

const NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export default function Rotina() {
  const { ready, missing, routine, routineFor, isChecked, checks } = useTasks();
  const today = todayIso();
  const todayWd = new Date().getDay();
  const [wd, setWd] = useState(todayWd);
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);
  if (!ready) return <Loading />;
  if (missing) return <MissingTables />;

  // data correspondente ao dia escolhido nesta semana (para marcar)
  const date = addDays(today, wd - todayWd);
  const list = routine.filter((r) => r.weekdays.includes(wd));
  const todayItems = routineFor(today);
  const doneToday = todayItems.filter((r) => isChecked(r.id, today)).length;

  // sequência: dias seguidos (até ontem, + hoje se completo) com a rotina toda feita
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const ds = addDays(today, -i), its = routineFor(ds);
    if (!its.length) continue;
    const all = its.every((r) => checks.some((c) => c.item_id === r.id && c.date === ds));
    if (all) streak++;
    else if (i === 0) continue;
    else break;
  }

  return (
    <>
      <div className="chips w" style={{ marginBottom: 0 }}>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <button key={d} className={d === wd ? 'on' : ''} onClick={() => setWd(d)}>{WD[d]}{d === todayWd ? ' •' : ''}</button>
        ))}
      </div>

      <PageSections page="rotina" title="a Rotina" sections={[
        { id: 'hoje', name: 'Rotina de hoje', desc: 'Quanto da rotina de hoje já foi feito e sua sequência', size: 'half', node: (
      <section className="card">
        <div className="row">
          <div className="sp">
            <div className="mut">Rotina de hoje</div>
            <div className="big" style={{ fontSize: 44 }}>{doneToday}/{todayItems.length}</div>
            <div className="mut">{streak > 0 ? `🔥 ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Complete a rotina para começar uma sequência'}</div>
          </div>
          <Ring p={todayItems.length ? doneToday / todayItems.length : 0} color="#34c759" size={86} />
        </div>
      </section>

        ) },
        { id: 'dia', name: 'Rotina do dia escolhido', desc: 'Itens do dia da semana, com check', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Rotina de {NAMES[wd]}</h2><span className="mut">{list.filter((r) => isChecked(r.id, date)).length}/{list.length}</span><button className="plus" onClick={() => setSheet(<RoutineForm weekday={wd} onClose={close} />)} aria-label="Novo item da rotina">+</button></div>
        {list.length ? list.map((r: RoutineItem) => <RoutineRow key={r.id} r={r} date={date} canCheck={date <= today} onEdit={() => setSheet(<RoutineForm item={r} onClose={close} />)} />)
          : <p className="empty">Nada na rotina de {NAMES[wd]}. Toque em + para adicionar (ex.: acordar, academia, skincare).</p>}
      </section>
        ) },
      ]} />
      <p className="note w">Itens da rotina se repetem nos dias escolhidos e aparecem na sua agenda. Dá para marcar hoje e dias passados desta semana.</p>
      {sheet}
    </>
  );
}
