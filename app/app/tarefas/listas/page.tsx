'use client';
import { useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading } from '@/components/finance/ui';
import { useTasks } from '@/components/tasks/TasksProvider';
import { listIcon, listProgress, ListForm, ListSheet, MissingTables } from '@/components/tasks/ui';
import type { TaskList } from '@/lib/types';

const SUGGEST = [
  { name: 'Mercado', kind: 'compras', color: '#6aae5a', daily_reset: false, items: ['Arroz', 'Feijão', 'Café', 'Frutas'] },
  { name: 'Autocuidado', kind: 'checklist', color: '#e59aab', daily_reset: true, items: ['Beber 2L de água', 'Alongar 10 min', 'Skincare', 'Dormir antes das 23h'] },
  { name: 'Casa', kind: 'checklist', color: '#4f8bdc', daily_reset: false, items: ['Trocar lâmpada da sala', 'Organizar armário'] },
] as const;

export default function Listas() {
  const { sb, household } = useFin();
  const { ready, missing, lists, items, itemDone, exec, refresh } = useTasks();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);
  if (!ready) return <Loading />;
  if (missing) return <MissingTables />;

  const open = (l: TaskList) => setSheet(<ListSheet list={l} onClose={close} onEdit={() => setSheet(<ListForm list={l} onClose={close} />)} />);
  async function suggest() {
    for (const [i, s] of SUGGEST.entries()) {
      const { data, error } = await sb.from('lists').insert({ household_id: household.id, name: s.name, kind: s.kind, color: s.color, daily_reset: s.daily_reset, sort: i }).select('id').single();
      if (error) return exec(Promise.resolve({ error }));
      await sb.from('list_items').insert(s.items.map((t, j) => ({ household_id: household.id, list_id: data.id, text: t, sort: j })));
    }
    await refresh();
  }

  return (
    <>
      <PageSections page="listas" title="Listas" sections={[
        { id: 'topo', name: 'Suas listas', desc: 'Criar lista e explicação', size: 'full', node: (
      <section className="card">
        <div className="hd"><h2>Suas listas</h2><button className="plus" onClick={() => setSheet(<ListForm onClose={close} />)} aria-label="Nova lista">+</button></div>
        <p className="mut" style={{ marginTop: 0 }}>Compras, checklists e rotinas de cuidado — compartilhadas com quem divide a casa com você.</p>
        {!lists.length && (
          <>
            <p className="empty">Nenhuma lista ainda.</p>
            <button className="go" onClick={suggest}>Criar listas sugeridas (Mercado, Autocuidado, Casa)</button>
          </>
        )}
      </section>
        ) },
        { id: 'grade', name: 'Cartões das listas', desc: 'Cada lista com progresso', size: 'full', node: lists.length > 0 && (
      <div className="lgrid">
        {lists.map((l) => {
          const p = listProgress(l, items, (i) => itemDone(i, l));
          const preview = items.filter((i) => i.list_id === l.id && !itemDone(i, l)).slice(0, 3);
          return (
            <button key={l.id} className="lcard lg" style={{ background: `linear-gradient(160deg, ${l.color}33, var(--card) 70%)` }} onClick={() => open(l)}>
              <span className="lico" style={{ background: l.color + '55' }}>{listIcon(l)}</span>
              <b>{l.name}</b>
              <span className="mut">{p.text}</span>
              <span className="lbar"><i style={{ width: `${p.total ? (p.n / p.total) * 100 : 0}%`, background: l.color }} /></span>
              {preview.length > 0 && <span className="lprev">{preview.map((i) => i.text).join(' · ')}</span>}
            </button>
          );
        })}
      </div>
        ) },
      ]} />
      {sheet}
    </>
  );
}
