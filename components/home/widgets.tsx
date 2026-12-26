'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { BillForm, TxForm } from '@/components/finance/forms';
import { BillRow, Ring, TxRow } from '@/components/finance/ui';
import { useBillToggle } from '@/components/finance/useBillToggle';
import { useDayAgenda, useTodayAgenda } from '@/components/finance/useDayAgenda';
import { brl, brl0, MESES, pad, todayIso } from '@/lib/format';
import { useTasks } from '@/components/tasks/TasksProvider';
import { FinDay, ListForm, listIcon, listProgress, useListItems, ListItemRow, RoutineForm, RoutineRow, TaskForm, TaskRow } from '@/components/tasks/ui';
import type { TaskList } from '@/lib/types';

type Open = (n: React.ReactNode) => void;
type W = { open: Open; close: () => void };

const WEEK = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const LinkTag = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="tag" style={{ padding: '8px 12px' }}>{children}</Link>
);

function Dia() {
  const { people, me } = useFin();
  const now = new Date(), h = now.getHours();
  const myName = people.find((p) => p.user_id === me.id)?.name;
  return (
    <section className="card w hero">
      <div className="mut">{h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}{myName ? `, ${myName}` : ''}</div>
      <h2 className="heroday">{WEEK[now.getDay()]}</h2>
      <div className="mut">{now.getDate()} de {MESES[now.getMonth()]}</div>
    </section>
  );
}

function Sobra({ open, close }: W) {
  const { month } = useFin();
  const { S } = useDayAgenda();
  return (
    <section className="card">
      <div className="hd"><h2>Finanças</h2><LinkTag href="/app/financas">Abrir ›</LinkTag></div>
      <div className="mut">Sobra em {MESES[month.m]}</div>
      <div className="big" style={S.left < 0 ? { color: 'var(--red)' } : undefined}>{brl(S.left)}</div>
      <div className="mut" style={{ marginTop: 6 }}>Entrou {brl0(S.ti)} · saiu {brl0(S.to + S.tb)}</div>
      <div className="row" style={{ gap: 10, marginTop: 16 }}>
        <button className="go alt" style={{ margin: 0 }} onClick={() => open(<TxForm preset={{ type: 'out' }} onClose={close} />)}>− Gasto</button>
        <button className="go lime" style={{ margin: 0 }} onClick={() => open(<TxForm preset={{ type: 'in' }} onClose={close} />)}>+ Ganho</button>
      </div>
    </section>
  );
}

function Agenda({ open, close }: W) {
  const now0 = new Date();
  const month = { y: now0.getFullYear(), m: now0.getMonth() };
  const { days, todayKey, S } = useTodayAgenda();
  const toggle = useBillToggle();
  const now = new Date();
  const today = days.get(todayKey);
  const last = new Date(month.y, month.m + 1, 0).getDate();
  const overdue = S.billViews.filter((b) => !b.isPaid && Math.min(b.due_day, last) < now.getDate());
  const next = S.billViews.find((b) => !b.isPaid && b.due_day > now.getDate());
  return (
    <section className="card">
      <div className="hd"><h2>Agenda de hoje</h2><LinkTag href="/app/calendario">Calendário ›</LinkTag></div>
      {overdue.length > 0 && <div className="err">{overdue.length} {overdue.length === 1 ? 'conta atrasada' : 'contas atrasadas'}: {overdue.map((b) => b.name).join(', ')}</div>}
      {today?.bills.map((b) => <BillRow key={b.id} b={b} onToggle={() => toggle(b)} onEdit={() => open(<BillForm bill={b} onClose={close} />)} />)}
      {today?.tx.map((t) => <TxRow key={t.id} t={t} onClick={() => open(<TxForm tx={t} onClose={close} />)} />)}
      {!today?.bills.length && !today?.tx.length && <p className="empty">Nada para hoje.{next ? ` Próxima conta: ${next.name}, dia ${next.due_day}.` : ''}</p>}
    </section>
  );
}

function Semana() {
  const { days, todayKey } = useTodayAgenda();
  const now = new Date();
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const list = Array.from({ length: 7 }, (_, i) => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
  const wk = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  return (
    <section className="card">
      <div className="hd"><h2>Esta semana</h2><LinkTag href="/app/calendario">Calendário ›</LinkTag></div>
      <div className="calgrid">
        {list.map((d, i) => {
          const k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, di = days.get(k);
          const pend = !!di?.bills.some((b) => !b.isPaid), paid = !!di?.bills.length && !pend;
          return (
            <Link key={k} href="/app/calendario" className={`day ${k === todayKey ? 'today' : ''}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <span className="wk" style={{ padding: 0 }}>{wk[i]}</span>
              <span className="dn">{d.getDate()}</span>
              <span className="dots">
                {pend && <i style={{ background: di!.overdue ? 'var(--red)' : '#4f8bdc' }} />}
                {paid && <i style={{ background: '#8aab7b' }} />}
                {di?.tx.some((t) => t.type === 'in') && <i style={{ background: 'var(--green)' }} />}
                {di?.tx.some((t) => t.type === 'out') && <i style={{ background: '#e0b13c' }} />}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Contas({ open, close }: W) {
  const { S } = useDayAgenda();
  const toggle = useBillToggle();
  const pend = S.billViews.filter((b) => !b.isPaid).slice(0, 4);
  return (
    <section className="card">
      <div className="hd"><h2>Próximas contas</h2><span className="mut">{S.paidCount}/{S.billViews.length} pagas</span></div>
      {pend.length ? pend.map((b) => <BillRow key={b.id} b={b} onToggle={() => toggle(b)} onEdit={() => open(<BillForm bill={b} onClose={close} />)} />)
        : <p className="empty">{S.billViews.length ? 'Tudo pago neste mês. 🎉' : 'Nenhuma conta fixa cadastrada.'}</p>}
      <Link href="/app/financas/contas" className="li">Ver todas →</Link>
    </section>
  );
}

function Categorias() {
  const { catOf } = useFin();
  const { S } = useDayAgenda();
  const m = new Map<string, { i: number; o: number }>();
  S.outCats.forEach((r) => m.set(r.id, { i: 0, o: r.total }));
  S.inCats.forEach((r) => m.set(r.id, { o: m.get(r.id)?.o ?? 0, i: r.total }));
  const rows = [...m.entries()].sort((a, b) => b[1].i + b[1].o - a[1].i - a[1].o).slice(0, 6);
  return (
    <section className="card">
      <div className="hd"><h2>Valores por categoria</h2><LinkTag href="/app/financas/relatorio">Detalhes ›</LinkTag></div>
      {rows.length ? rows.map(([id, v]) => {
        const c = catOf(id || null), net = Math.round((v.i - v.o) * 100) / 100;
        return (
          <div className="li" key={id || 'x'}>
            <span className="dot" style={{ background: c.color }} />
            <span className="t"><div>{c.name}</div></span>
            <span className="vals">
              <span className={net >= 0 ? 'vin' : 'vout'}><b>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</b></span>
              {v.i > 0 && v.o > 0 && <span className="vsub">entrou {brl0(v.i)} · saiu {brl0(v.o)}</span>}
            </span>
          </div>
        );
      }) : <p className="empty">Nada lançado neste mês.</p>}
    </section>
  );
}

function Metas({ open, close }: W) {
  const { goals, goalSaved } = useFin();
  return (
    <section className="card soon">
      <div className="hd"><h2>Metas</h2><LinkTag href="/app/financas/metas">Ver metas ›</LinkTag></div>
      {goals.length ? goals.slice(0, 3).map((g) => (
        <div className="li" key={g.id}>
          <Ring p={(goalSaved[g.id] ?? 0) / g.target} color={g.color} size={56} />
          <div className="t"><div>{g.name}</div><div>{brl0(goalSaved[g.id] ?? 0)} de {brl0(g.target)}</div></div>
          <button className="tag" style={{ padding: '10px 12px' }} onClick={() => open(<TxForm preset={{ type: 'out', toGoal: g.id }} onClose={close} />)}>+ Guardar</button>
        </div>
      )) : <p className="empty">Nenhuma meta ainda.</p>}
    </section>
  );
}

function Ultimos({ open, close }: W) {
  const { tx } = useFin();
  return (
    <section className="card">
      <div className="hd"><h2>Últimos lançamentos</h2><LinkTag href="/app/financas/lancamentos">Todos ›</LinkTag></div>
      {tx.length ? tx.slice(0, 5).map((t) => <TxRow key={t.id} t={t} onClick={() => open(<TxForm tx={t} onClose={close} />)} />) : <p className="empty">Nada lançado neste mês.</p>}
    </section>
  );
}

function Tarefas({ open, close }: W) {
  const { ready, missing, tasks } = useTasks();
  const { days } = useTodayAgenda();
  const today = todayIso();
  if (!ready) return <section className="card"><p className="empty">Carregando tarefas…</p></section>;
  if (missing) return <section className="card"><div className="hd"><h2>Tarefas</h2></div><p className="mut" style={{ margin: 0 }}>Rode 0006_tasks.sql no Supabase para ativar.</p></section>;
  const mine = tasks.filter((t) => t.due_date === today || (!t.done_at && t.due_date && t.due_date < today));
  const done = mine.filter((t) => t.done_at).length;
  return (
    <section className="card">
      <div className="hd"><h2>Tarefas de hoje</h2><span className="mut">{done}/{mine.length}</span><LinkTag href="/app/tarefas">Abrir ›</LinkTag></div>
      <FinDay bills={days.get(today)?.bills ?? []} tx={days.get(today)?.tx ?? []} date={today} compact />
      {mine.length ? mine.slice(0, 6).map((t) => <TaskRow key={t.id} t={t} showDate={t.due_date !== today} onEdit={() => open(<TaskForm task={t} onClose={close} />)} />) : <p className="empty">Nenhuma tarefa para hoje.</p>}
      <button className="ghost" onClick={() => open(<TaskForm date={today} onClose={close} />)}>+ Nova tarefa</button>
    </section>
  );
}

function Rotina({ open, close }: W) {
  const { ready, missing, routineFor, isChecked } = useTasks();
  const today = todayIso();
  if (!ready || missing) return null as unknown as React.ReactElement;
  const its = routineFor(today);
  const n = its.filter((r) => isChecked(r.id, today)).length;
  return (
    <section className="card">
      <div className="hd"><h2>Rotina de hoje</h2><span className="mut">{n}/{its.length}</span><LinkTag href="/app/tarefas/rotina">Abrir ›</LinkTag></div>
      {its.length ? its.map((r) => <RoutineRow key={r.id} r={r} date={today} onEdit={() => open(<RoutineForm item={r} onClose={close} />)} />) : <p className="empty">Nada na rotina de hoje.</p>}
    </section>
  );
}

function Listas({ open, close }: W) {
  const { ready, missing, lists, items, itemDone } = useTasks();
  // lista aberta dentro do card (lembrada neste aparelho)
  const [sel, setSel] = useState<string | null>(() => { try { return localStorage.getItem('home-list'); } catch { return null; } });
  const pick = (id: string | null) => { setSel(id); try { id ? localStorage.setItem('home-list', id) : localStorage.removeItem('home-list'); } catch {} };
  if (!ready || missing) return null as unknown as React.ReactElement;
  const cur = lists.find((l) => l.id === sel);
  if (cur) return <ListInCard key={cur.id} list={cur} onBack={() => pick(null)} />;
  return (
    <section className="card">
      <div className="hd"><h2>Listas</h2><span className="mut">{lists.length}</span><LinkTag href="/app/tarefas/listas">Abrir ›</LinkTag></div>
      {lists.length ? lists.map((l) => {
        const p = listProgress(l, items, (i) => itemDone(i, l));
        return (
          <button className="li hlist" key={l.id} onClick={() => pick(l.id)}>
            <span className="lico" style={{ background: l.color + '33', color: l.color }}>{listIcon(l)}</span>
            <span className="t">
              <div>{l.name}</div>
              <div>{p.text}</div>
              <span className="lbar" style={{ marginTop: 8 }}><i style={{ width: `${p.total ? (p.n / p.total) * 100 : 0}%`, background: l.color }} /></span>
            </span>
            <span className="mut" aria-hidden style={{ fontSize: 22 }}>›</span>
          </button>
        );
      }) : <p className="empty">Você ainda não tem listas.</p>}
      <button className="ghost" onClick={() => open(<ListForm onClose={close} />)}>+ Nova lista</button>
    </section>
  );
}

/** Uma lista aberta dentro do card do Hoje: só marcar (adicionar e apagar ficam em Tarefas › Listas). */
function ListInCard({ list, onBack }: { list: TaskList; onBack: () => void }) {
  const { ordered, p, toggle, isDone } = useListItems(list);
  return (
    <section className="card">
      <button className="lback" onClick={onBack}>‹ Listas</button>
      <div className="row" style={{ gap: 12, margin: '10px 0 4px' }}>
        <span className="lico" style={{ background: list.color + '33', color: list.color }}>{listIcon(list)}</span>
        <div className="sp"><h2 style={{ margin: 0, fontSize: 22 }}>{list.name}</h2><div className="mut" style={{ fontSize: 15 }}>{p.text}</div></div>
      </div>
      <div className="lbar" style={{ margin: '10px 0 6px' }}><i style={{ width: `${p.total ? (p.n / p.total) * 100 : 0}%`, background: list.color }} /></div>
      {ordered.length
        ? ordered.map((it) => <ListItemRow key={it.id} it={it} on={isDone(it)} onToggle={() => toggle(it)} />)
        : <p className="empty">Lista vazia. Adicione itens em Tarefas › Listas.</p>}
    </section>
  );
}

/** Catálogo de blocos da tela Hoje (a ordem aqui é a padrão). */
export const WIDGETS: { id: string; name: string; desc: string; area: 'Geral' | 'Finanças' | 'Calendário' | 'Tarefas'; on: boolean; C: (p: W) => React.ReactElement }[] = [
  { id: 'dia', name: 'Dia de hoje', desc: 'Saudação, dia da semana e data', area: 'Geral', on: true, C: Dia },
  { id: 'sobra', name: 'Sobra do mês', desc: 'Quanto sobra, com botões de gasto e ganho', area: 'Finanças', on: true, C: Sobra },
  { id: 'agenda', name: 'Agenda de hoje', desc: 'Contas que vencem e lançamentos do dia', area: 'Calendário', on: true, C: Agenda },
  { id: 'semana', name: 'Esta semana', desc: 'Mini calendário com o que tem em cada dia', area: 'Calendário', on: false, C: Semana },
  { id: 'contas', name: 'Próximas contas', desc: 'Contas a pagar, com check', area: 'Finanças', on: true, C: Contas },
  { id: 'categorias', name: 'Valores por categoria', desc: 'Resultado de cada categoria no mês', area: 'Finanças', on: false, C: Categorias },
  { id: 'metas', name: 'Metas', desc: 'Progresso e botão para guardar', area: 'Finanças', on: true, C: Metas },
  { id: 'ultimos', name: 'Últimos lançamentos', desc: 'Os lançamentos mais recentes', area: 'Finanças', on: false, C: Ultimos },
  { id: 'tarefas', name: 'Tarefas de hoje', desc: 'Tarefas do dia e atrasadas, com check', area: 'Tarefas', on: true, C: Tarefas },
  { id: 'rotina', name: 'Rotina de hoje', desc: 'Itens da rotina do dia, com check', area: 'Tarefas', on: true, C: Rotina },
  { id: 'listas', name: 'Listas', desc: 'Suas listas; toque numa para abrir e marcar os itens', area: 'Tarefas', on: true, C: Listas },
];

export type LayoutItem = { id: string; on: boolean };
export const DEFAULT_LAYOUT: LayoutItem[] = WIDGETS.map(({ id, on }) => ({ id, on }));

/** Junta o que a pessoa salvou com o catálogo atual (blocos novos entram no fim). */
export function normalizeLayout(saved: unknown): LayoutItem[] {
  if (!Array.isArray(saved)) return DEFAULT_LAYOUT;
  const known = new Set(WIDGETS.map((w) => w.id));
  const seen = new Set<string>();
  const out: LayoutItem[] = [];
  for (const it of saved) {
    if (it && typeof it.id === 'string' && known.has(it.id) && !seen.has(it.id)) {
      seen.add(it.id);
      out.push({ id: it.id, on: Boolean(it.on) });
    }
  }
  WIDGETS.forEach((w) => !seen.has(w.id) && out.push({ id: w.id, on: w.on }));
  return out;
}
