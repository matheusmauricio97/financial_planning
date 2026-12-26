'use client';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useFin } from '@/components/finance/FinanceProvider';
import { ConfirmButton, Sheet } from '@/components/finance/ui';
import { DIAS, hm, MESES, pDate, PAL, todayIso } from '@/lib/format';
import type { ListItem, Priority, RoutineItem, Task, TaskList } from '@/lib/types';
import { useTasks } from './TasksProvider';
import { useRouter } from 'next/navigation';
import { useBillToggle } from '@/components/finance/useBillToggle';
import type { BillView } from '@/components/finance/ui';
import type { Tx } from '@/lib/types';
import { brl0 } from '@/lib/format';

export const PRIO: Record<Priority, { label: string; color: string }> = {
  alta: { label: 'Alta', color: '#d9534f' },
  media: { label: 'Média', color: '#e0b13c' },
  baixa: { label: 'Baixa', color: '#8aab7b' },
  nenhuma: { label: 'Nenhuma', color: '#b0aca6' },
};
const PRIO_ORDER: Priority[] = ['alta', 'media', 'baixa', 'nenhuma'];
export const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const dayLabel = (ds: string) => {
  const d = pDate(ds);
  const t = todayIso();
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const tomorrow = `${tm.getFullYear()}-${String(tm.getMonth() + 1).padStart(2, '0')}-${String(tm.getDate()).padStart(2, '0')}`;
  if (ds === t) return 'Hoje';
  if (ds === tomorrow) return 'Amanhã';
  return `${DIAS[d.getDay()]}., ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
};

/* ---------------- ações rápidas (mostram na hora, salvam por trás) ---------------- */
export function useTaskToggle() {
  const { sb } = useFin();
  const { setTasks, exec } = useTasks();
  return (t: Task) => {
    const done_at = t.done_at ? null : new Date().toISOString();
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done_at } : x)));
    return exec(sb.from('tasks').update({ done_at }).eq('id', t.id));
  };
}
export function useRoutineToggle() {
  const { sb, household } = useFin();
  const { setChecks, isChecked, exec } = useTasks();
  return (r: RoutineItem, date: string) => {
    if (isChecked(r.id, date)) {
      setChecks((cs) => cs.filter((c) => !(c.item_id === r.id && c.date === date)));
      return exec(sb.from('routine_checks').delete().eq('item_id', r.id).eq('date', date));
    }
    setChecks((cs) => [...cs, { item_id: r.id, date }]);
    return exec(sb.from('routine_checks').insert({ item_id: r.id, household_id: household.id, date }));
  };
}

/* ---------------- linhas ---------------- */
export function TaskRow({ t, onEdit, showDate }: { t: Task; onEdit: () => void; showDate?: boolean }) {
  const toggle = useTaskToggle();
  const { personOf } = useFin();
  const late = !t.done_at && t.due_date && t.due_date < todayIso();
  return (
    <div className={`li ${t.done_at ? 'done' : ''}`}>
      <button className={`chk ${t.done_at ? 'on' : ''}`} onClick={() => toggle(t)} aria-label={`${t.done_at ? 'Desmarcar' : 'Concluir'} ${t.title}`}>{t.done_at ? '✓' : ''}</button>
      <span className="dot" style={{ background: PRIO[t.priority].color, opacity: t.priority === 'nenhuma' ? 0.5 : 1 }} aria-label={`Prioridade ${PRIO[t.priority].label}`} />
      {t.due_time && <span className="tm">{hm(t.due_time)}</span>}
      <button className="t" onClick={onEdit}>
        <div>{t.title}</div>
        {(showDate || t.notes || personOf(t.person_id) || late) && (
          <div><span>
            {showDate && t.due_date ? <span style={late ? { color: 'var(--red)' } : undefined}>{dayLabel(t.due_date)}</span> : null}
            {showDate && t.due_date && (t.notes || personOf(t.person_id)) ? ' · ' : ''}
            {personOf(t.person_id)?.name}{personOf(t.person_id) && t.notes ? ' · ' : ''}{t.notes}
          </span></div>
        )}
      </button>
      <button className="more" onClick={onEdit} aria-label={`Editar ${t.title}`}>⋯</button>
    </div>
  );
}

export function RoutineRow({ r, date, onEdit, canCheck = true }: { r: RoutineItem; date: string; onEdit: () => void; canCheck?: boolean }) {
  const { isChecked } = useTasks();
  const toggle = useRoutineToggle();
  const on = isChecked(r.id, date);
  return (
    <div className={`li ${on ? 'done' : ''}`}>
      <button className={`chk ${on ? 'on' : ''}`} disabled={!canCheck} onClick={() => toggle(r, date)} aria-label={`${on ? 'Desmarcar' : 'Marcar'} ${r.title}`}>{on ? '✓' : ''}</button>
      <span className="tm">{hm(r.time) || '—'}</span>
      <button className="t" onClick={onEdit}>
        <div>{r.title}</div>
        {r.note && <div><span>{r.note}</span></div>}
      </button>
      <button className="more" onClick={onEdit} aria-label={`Editar ${r.title}`}>⋯</button>
    </div>
  );
}

/* ---------------- adicionar rápido ---------------- */
export function QuickAdd({ date }: { date: string | null }) {
  const { sb, household } = useFin();
  const { exec } = useTasks();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [prio, setPrio] = useState<Priority>('media');
  const [busy, setBusy] = useState(false);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const v = title.trim().slice(0, 120);
    if (!v) return;
    setBusy(true);
    await exec(sb.from('tasks').insert({ household_id: household.id, title: v, due_date: date, due_time: time || null, priority: prio }));
    setBusy(false);
    setTitle('');
    setTime('');
  }
  return (
    <form onSubmit={add} className="quick">
      <div className="quickrow">
        <input className="inp" placeholder="Adicionar uma tarefa" aria-label="Nova tarefa" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <input className="inp time" type="time" aria-label="Horário (opcional)" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <div className="chips" style={{ marginBottom: 10 }}>
        {PRIO_ORDER.map((p) => (
          <button type="button" key={p} className={prio === p ? 'on' : ''} onClick={() => setPrio(p)}><span className="dot" style={{ background: PRIO[p].color }} />{PRIO[p].label}</button>
        ))}
      </div>
      <button className="go" disabled={busy || !title.trim()} style={{ marginTop: 0 }}>{busy ? 'Adicionando…' : 'Adicionar tarefa'}</button>
    </form>
  );
}

/* ---------------- formulários ---------------- */
export function TaskForm({ task, date, onClose }: { task?: Task; date?: string | null; onClose: () => void }) {
  const { sb, household, people } = useFin();
  const { exec } = useTasks();
  const isNew = !task;
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [noDate, setNoDate] = useState(task ? !task.due_date : date === null);
  const [due, setDue] = useState(task?.due_date ?? date ?? todayIso());
  const [time, setTime] = useState(hm(task?.due_time));
  const [prio, setPrio] = useState<Priority>(task?.priority ?? 'media');
  const [person, setPerson] = useState(task?.person_id ?? '');
  const [err, setErr] = useState('');

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setErr('Dê um nome para a tarefa.');
    const row = { title: title.trim().slice(0, 120), notes: notes.trim().slice(0, 1000), due_date: noDate ? null : due, due_time: noDate || !time ? null : time, priority: prio, person_id: person || null };
    const ok = isNew
      ? await exec(sb.from('tasks').insert({ ...row, household_id: household.id }), 'Tarefa criada')
      : await exec(sb.from('tasks').update(row).eq('id', task.id), 'Tarefa salva');
    if (ok) onClose();
  }
  async function remove() {
    if (!task) return;
    onClose();
    await exec(sb.from('tasks').delete().eq('id', task.id), 'Tarefa excluída');
  }

  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{isNew ? 'Nova tarefa' : 'Editar tarefa'}</h2>
        {err && <div className="err">{err}</div>}
        <label className="fld"><span>Tarefa</span><input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus={isNew} placeholder="Ex: Responder a lista de espera" /></label>
        <div className="chips" style={{ marginBottom: 10 }}>
          <button type="button" className={!noDate ? 'on' : ''} onClick={() => setNoDate(false)}>Com data</button>
          <button type="button" className={noDate ? 'on' : ''} onClick={() => setNoDate(true)}>Sem data</button>
        </div>
        {!noDate && (
          <div className="two">
            <label className="fld"><span>Dia</span><input type="date" required value={due} onChange={(e) => setDue(e.target.value)} /></label>
            <label className="fld"><span>Horário (opcional)</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
          </div>
        )}
        <div className="fld"><span>Prioridade</span></div>
        <div className="chips">
          {PRIO_ORDER.map((p) => <button type="button" key={p} className={prio === p ? 'on' : ''} onClick={() => setPrio(p)}><span className="dot" style={{ background: PRIO[p].color }} />{PRIO[p].label}</button>)}
        </div>
        {people.length > 1 && (
          <label className="fld"><span>Responsável (opcional)</span>
            <select value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">Ninguém em especial</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
        )}
        <label className="fld"><span>Observação (opcional)</span><input maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <button className="go">{isNew ? 'Criar tarefa' : 'Salvar'}</button>
        {!isNew && <ConfirmButton label="Excluir tarefa" onConfirm={remove} />}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

export function RoutineForm({ item, weekday, onClose }: { item?: RoutineItem; weekday?: number; onClose: () => void }) {
  const { sb, household } = useFin();
  const { exec, routine } = useTasks();
  const isNew = !item;
  const [title, setTitle] = useState(item?.title ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  const [time, setTime] = useState(hm(item?.time));
  const [days, setDays] = useState<number[]>(item?.weekdays ?? (weekday != null ? [weekday] : [1, 2, 3, 4, 5]));
  const [err, setErr] = useState('');
  const flip = (d: number) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort());

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setErr('Dê um nome para o item.');
    if (!days.length) return setErr('Escolha pelo menos um dia da semana.');
    const row = { title: title.trim().slice(0, 80), note: note.trim().slice(0, 120), time: time || null, weekdays: days };
    const ok = isNew
      ? await exec(sb.from('routine_items').insert({ ...row, household_id: household.id, sort: routine.length }), 'Item adicionado à rotina')
      : await exec(sb.from('routine_items').update(row).eq('id', item.id), 'Rotina salva');
    if (ok) onClose();
  }
  async function remove() {
    if (!item) return;
    onClose();
    await exec(sb.from('routine_items').delete().eq('id', item.id), 'Item removido da rotina');
  }

  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{isNew ? 'Novo item da rotina' : 'Editar rotina'}</h2>
        {err && <div className="err">{err}</div>}
        <label className="fld"><span>O quê</span><input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus={isNew} placeholder="Ex: Academia" /></label>
        <div className="two">
          <label className="fld"><span>Horário (opcional)</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
          <label className="fld"><span>Detalhe (opcional)</span><input maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex: 60 min" /></label>
        </div>
        <div className="fld"><span>Repete em</span></div>
        <div className="chips">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <button type="button" key={d} className={days.includes(d) ? 'on' : ''} onClick={() => flip(d)}>{WD[d]}</button>)}
        </div>
        <div className="chips" style={{ marginTop: -6 }}>
          <button type="button" className="nw" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>Todos os dias</button>
          <button type="button" className="nw" onClick={() => setDays([1, 2, 3, 4, 5])}>Dias úteis</button>
          <button type="button" className="nw" onClick={() => setDays([0, 6])}>Fim de semana</button>
        </div>
        <button className="go">{isNew ? 'Adicionar' : 'Salvar'}</button>
        {!isNew && <ConfirmButton label="Remover da rotina" onConfirm={remove} />}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

/* ---------------- listas ---------------- */
export const listIcon = (l: TaskList) => (l.kind === 'compras' ? '🛒' : l.daily_reset ? '♡' : '☰');
export function listProgress(l: TaskList, items: ListItem[], done: (i: ListItem) => boolean) {
  const mine = items.filter((i) => i.list_id === l.id);
  const n = mine.filter(done).length;
  const unit = l.kind === 'compras' ? 'no carrinho' : l.daily_reset ? 'passos hoje' : 'feitos';
  return { n, total: mine.length, text: `${n} de ${mine.length} ${unit}` };
}

/** Itens de uma lista, numa ordem que não muda enquanto ela está aberta, e o check de cada um. */
export function useListItems(list: TaskList) {
  const { sb } = useFin();
  const { items, setItems, itemDone, exec } = useTasks();
  const mine = items.filter((i) => i.list_id === list.id);
  const arrange = (xs: ListItem[]) => [...xs.filter((i) => !itemDone(i, list)), ...xs.filter((i) => itemDone(i, list))].map((i) => i.id);
  // Marcados vão para o fim, mas só um instante depois do último toque (com animação),
  // para o próximo item não "fugir" do dedo enquanto a pessoa vai marcando.
  const [order, setOrder] = useState(() => arrange(mine));
  const latest = useRef(() => arrange(mine));
  latest.current = () => arrange(mine);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const settle = () => {
    const next = latest.current();
    const apply = () => flushSync(() => setOrder(next));
    const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (d.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) d.startViewTransition(apply);
    else apply();
  };
  const byId = new Map(mine.map((i) => [i.id, i]));
  // itens novos (adicionados com a lista aberta) aparecem no topo
  const ordered = [...mine.filter((i) => !order.includes(i.id)).reverse(), ...order.map((id) => byId.get(id)).filter((i): i is ListItem => Boolean(i))];
  const p = listProgress(list, items, (i) => itemDone(i, list));
  const toggle = (it: ListItem) => {
    const done_on = itemDone(it, list) ? null : todayIso();
    try { navigator.vibrate?.(8); } catch {}
    setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, done_on } : x)));
    exec(sb.from('list_items').update({ done_on }).eq('id', it.id));
    clearTimeout(timer.current);
    timer.current = setTimeout(settle, 650);
  };
  return { mine, ordered, p, toggle, isDone: (it: ListItem) => itemDone(it, list) };
}

/** Linha de item com check (a linha inteira marca). */
export function ListItemRow({ it, on, onToggle, onDelete }: { it: ListItem; on: boolean; onToggle: () => void; onDelete?: () => void }) {
  return (
    <div className={`li litem ${on ? 'done' : ''}`} style={{ viewTransitionName: `li-${it.id}` } as React.CSSProperties}>
      <button className="lcheck" role="checkbox" aria-checked={on} onClick={onToggle}>
        <span className={`chk ${on ? 'on' : ''}`} aria-hidden>{on ? '✓' : ''}</span>
        <span className="t"><div>{it.text}</div></span>
      </button>
      {onDelete && <button className="more del" aria-label={`Apagar ${it.text}`} onClick={onDelete}>×</button>}
    </div>
  );
}

export function ListSheet({ list, onClose, onEdit }: { list: TaskList; onClose: () => void; onEdit: () => void }) {
  const { sb, household } = useFin();
  const { setItems, itemDone, exec } = useTasks();
  const [text, setText] = useState('');
  const { mine, ordered, p, toggle } = useListItems(list);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const v = text.trim().slice(0, 120);
    if (!v) return;
    setText('');
    await exec(sb.from('list_items').insert({ household_id: household.id, list_id: list.id, text: v, sort: mine.length }));
  }
  const clearDone = () => {
    const done = mine.filter((i) => itemDone(i, list));
    if (!done.length) return;
    if (list.kind === 'compras') {
      setItems((xs) => xs.filter((x) => !done.some((d) => d.id === x.id)));
      exec(sb.from('list_items').delete().in('id', done.map((d) => d.id)), 'Itens comprados removidos');
    } else {
      setItems((xs) => xs.map((x) => (x.list_id === list.id ? { ...x, done_on: null } : x)));
      exec(sb.from('list_items').update({ done_on: null }).eq('list_id', list.id), 'Lista desmarcada');
    }
  };

  return (
    <Sheet onClose={onClose}>
      <div className="row" style={{ marginBottom: 6 }}>
        <span className="lico" style={{ background: list.color + '33', color: list.color }}>{listIcon(list)}</span>
        <div className="sp"><h2 style={{ margin: 0 }}>{list.name}</h2><div className="mut">{p.text}</div></div>
        <button className="tag" style={{ padding: '10px 12px' }} onClick={onEdit}>Editar</button>
      </div>
      <div className="lbar"><i style={{ width: `${p.total ? (p.n / p.total) * 100 : 0}%`, background: list.color }} /></div>
      <form className="addrow" onSubmit={add} style={{ marginTop: 14 }}>
        <input placeholder={list.kind === 'compras' ? 'Adicionar item (ex: arroz)' : 'Adicionar passo'} aria-label="Novo item" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />
        <button>Adicionar</button>
      </form>
      {ordered.length ? ordered.map((it) => (
        <ListItemRow key={it.id} it={it} on={itemDone(it, list)} onToggle={() => toggle(it)}
          onDelete={() => { setItems((xs) => xs.filter((x) => x.id !== it.id)); exec(sb.from('list_items').delete().eq('id', it.id)); }} />
      )) : <p className="empty">Lista vazia. Adicione o primeiro item acima.</p>}
      {p.n > 0 && <button className="ghost" onClick={clearDone}>{list.kind === 'compras' ? 'Tirar os itens comprados' : 'Desmarcar tudo'}</button>}
      {list.daily_reset && <p className="note" style={{ marginTop: 10 }}>Esta lista se desmarca sozinha a cada dia.</p>}
      <button className="ghost" onClick={onClose}>Fechar</button>
    </Sheet>
  );
}

export function ListForm({ list, onClose }: { list?: TaskList; onClose: () => void }) {
  const { sb, household } = useFin();
  const { exec, lists } = useTasks();
  const isNew = !list;
  const [name, setName] = useState(list?.name ?? '');
  const [kind, setKind] = useState<TaskList['kind']>(list?.kind ?? 'checklist');
  const [daily, setDaily] = useState(list?.daily_reset ?? false);
  const [color, setColor] = useState(list?.color ?? PAL[(lists.length + 1) % PAL.length]);
  const [err, setErr] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErr('Dê um nome para a lista.');
    const row = { name: name.trim().slice(0, 40), kind, daily_reset: kind === 'checklist' && daily, color };
    const ok = isNew
      ? await exec(sb.from('lists').insert({ ...row, household_id: household.id, sort: lists.length }), 'Lista criada')
      : await exec(sb.from('lists').update(row).eq('id', list.id), 'Lista salva');
    if (ok) onClose();
  }
  async function remove() {
    if (!list) return;
    onClose();
    await exec(sb.from('lists').delete().eq('id', list.id), 'Lista excluída');
  }
  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{isNew ? 'Nova lista' : 'Editar lista'}</h2>
        {err && <div className="err">{err}</div>}
        <label className="fld"><span>Nome</span><input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoFocus={isNew} placeholder="Ex: Mercado" /></label>
        <div className="fld"><span>Tipo</span></div>
        <div className="chips">
          <button type="button" className={kind === 'compras' ? 'on' : ''} onClick={() => setKind('compras')}>🛒 Compras</button>
          <button type="button" className={kind === 'checklist' ? 'on' : ''} onClick={() => setKind('checklist')}>☰ Checklist</button>
        </div>
        {kind === 'checklist' && (
          <label className="check"><input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)} /><span>Desmarcar tudo a cada dia (bom para rotinas como autocuidado)</span></label>
        )}
        <div className="fld"><span>Cor</span></div>
        <div className="chips">{PAL.map((p) => <button type="button" key={p} className={`sw ${p === color ? 'on' : ''}`} style={{ background: p }} onClick={() => setColor(p)} aria-label="Escolher cor" />)}</div>
        <button className="go">{isNew ? 'Criar lista' : 'Salvar'}</button>
        {!isNew && <ConfirmButton label="Excluir lista" onConfirm={remove} />}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

export function MissingTables() {
  return (
    <section className="card w">
      <div className="err">Falta criar as tabelas de Tarefas: no Supabase, rode o arquivo supabase/migrations/0006_tasks.sql (SQL Editor › Run) e recarregue a página.</div>
    </section>
  );
}

/* ---------------- finanças dentro das tarefas ---------------- */

/** Verbo do item financeiro: futuro/hoje = a fazer; passado = feito. */
function finVerb(type: 'in' | 'out', isGoal: boolean, past: boolean) {
  if (isGoal) return type === 'out' ? (past ? 'Guardado' : 'Guardar') : past ? 'Resgatado' : 'Resgatar';
  return type === 'in' ? (past ? 'Recebido' : 'Receber') : past ? 'Pago' : 'Pagar';
}

export function FinBillRow({ b }: { b: BillView }) {
  const { catOf, subOf, goals, personOf } = useFin();
  const toggle = useBillToggle();
  const router = useRouter();
  const c = catOf(b.category_id);
  const sub = goals.find((g) => g.id === b.goal_id)?.name ?? subOf(b.subcategory_id)?.name;
  const v = b.isPaid ? b.paidAmount : b.amount;
  return (
    <div className={`li fin ${b.isPaid ? 'done' : ''}`}>
      <button className={`chk ${b.isPaid ? 'on' : ''}`} onClick={() => toggle(b)} aria-label={`Marcar ${b.name} como ${b.isPaid ? 'não paga' : 'paga'}`}>{b.isPaid ? '✓' : ''}</button>
      <span className="finic out">↑</span>
      <button className="t" onClick={() => router.push('/app/financas/contas')}>
        <div>{finVerb('out', c.is_goals, b.isPaid)} <b>{brl0(v)}</b> · {c.name}</div>
        <div><span>{sub ? `${sub} · ` : ''}conta fixa{personOf(b.person_id) ? ` · ${personOf(b.person_id)!.name}` : ''}</span></div>
      </button>
      <span className="more" aria-hidden="true">›</span>
    </div>
  );
}

export function FinTxRow({ t }: { t: Tx }) {
  const { catOf, subOf, goals, personOf } = useFin();
  const router = useRouter();
  const c = catOf(t.category_id);
  const sub = goals.find((g) => g.id === t.goal_id)?.name ?? subOf(t.subcategory_id)?.name;
  const past = t.date < todayIso();
  const extra = [sub, personOf(t.person_id)?.name, t.installment_of ? `${t.repeat_kind === 'm' ? 'mês' : 'parcela'} ${t.installment_n}/${t.installment_of}` : null].filter(Boolean).join(' · ');
  return (
    <button className={`li fin ${past ? 'done' : ''}`} onClick={() => router.push('/app/financas/lancamentos')}>
      <span className={`finic ${t.type}`}>{t.type === 'in' ? '↓' : '↑'}</span>
      <span className="t">
        <div>{finVerb(t.type, c.is_goals, past)} <b style={{ color: t.type === 'in' ? 'var(--green)' : undefined }}>{brl0(t.amount)}</b> · {c.name}</div>
        {extra && <div><span>{extra}</span></div>}
      </span>
      <span className="more" aria-hidden="true">›</span>
    </button>
  );
}

/** Resumo de dinheiro de um dia: quanto entra e quanto sai (contas + lançamentos). */
export function finSummary(bills: BillView[], tx: Tx[]) {
  const inV = tx.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  const outV = tx.filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0) + bills.reduce((s, b) => s + (b.isPaid ? b.paidAmount : b.amount), 0);
  return { inV, outV, n: bills.length + tx.length };
}

/** Bloco "Finanças do dia" usado na agenda de tarefas e na tela Hoje. */
export function FinDay({ bills, tx, date, compact }: { bills: BillView[]; tx: Tx[]; date: string; compact?: boolean }) {
  if (!bills.length && !tx.length) return null;
  const s = finSummary(bills, tx);
  const past = date < todayIso();
  const cats = groupByCategory(bills, tx);
  const net = Math.round((s.inV - s.outV) * 100) / 100;
  return (
    <div className="finday">
      <div className="findayhd">
        <b>Finanças do dia <span className={`netv ${net >= 0 ? 'pos' : 'neg'}`} style={{ marginLeft: 6 }}>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</span></b>
        <span className="mut">
          {s.inV > 0 && <span style={{ color: 'var(--green)' }}>{past ? 'entrou' : 'receber'} {brl0(s.inV)}</span>}
          {s.inV > 0 && s.outV > 0 && ' · '}
          {s.outV > 0 && <span>{past ? 'saiu' : 'pagar'} {brl0(s.outV)}</span>}
        </span>
      </div>
      {(compact ? cats.slice(0, 4) : cats).map((c) => <FinCatRow key={c.id || 'x'} c={c} past={past} />)}
      {compact && cats.length > 4 && <p className="mut" style={{ fontSize: 14, margin: '6px 0 0' }}>+ {cats.length - 4} categorias no Relatório</p>}
    </div>
  );
}

type CatDay = { id: string; inV: number; outV: number; n: number; bills: number; pending: number };

/** Agrupa contas e lançamentos do dia por categoria. */
function groupByCategory(bills: BillView[], tx: Tx[]): CatDay[] {
  const m = new Map<string, CatDay>();
  const g = (id: string | null) => {
    const k = id ?? '';
    if (!m.has(k)) m.set(k, { id: k, inV: 0, outV: 0, n: 0, bills: 0, pending: 0 });
    return m.get(k)!;
  };
  bills.forEach((b) => { const c = g(b.category_id); c.outV += b.isPaid ? b.paidAmount : b.amount; c.n++; c.bills++; if (!b.isPaid) c.pending++; });
  tx.forEach((t) => { const c = g(t.category_id); if (t.type === 'in') c.inV += t.amount; else c.outV += t.amount; c.n++; });
  return [...m.values()].sort((a, b) => b.inV + b.outV - a.inV - a.outV);
}

function FinCatRow({ c, past }: { c: CatDay; past: boolean }) {
  const { catOf } = useFin();
  const router = useRouter();
  const cat = catOf(c.id || null);
  const net = Math.round((c.inV - c.outV) * 100) / 100;
  const detail = [
    c.inV > 0 && c.outV > 0 ? `${past ? 'entrou' : 'receber'} ${brl0(c.inV)} · ${past ? 'saiu' : 'pagar'} ${brl0(c.outV)}` : '',
    `${c.n} ${c.n === 1 ? 'lançamento' : 'lançamentos'}`,
    c.pending ? `${c.pending} ${c.pending === 1 ? 'conta a pagar' : 'contas a pagar'}` : '',
  ].filter(Boolean).join(' · ');
  return (
    <button className="li fin" onClick={() => router.push('/app/financas/relatorio')}>
      <span className="dot" style={{ background: cat.color }} />
      <span className="t">
        <div>{cat.name}</div>
        <div><span>{detail}</span></div>
      </span>
      <span className={`netv ${net >= 0 ? 'pos' : 'neg'}`}>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</span>
      <span className="more" aria-hidden="true">›</span>
    </button>
  );
}
