'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { BillForm, TxForm } from '@/components/finance/forms';
import { BillRow, Loading, Ring, TxRow, type BillView } from '@/components/finance/ui';
import { useBillToggle } from '@/components/finance/useBillToggle';
import { useDayAgenda } from '@/components/finance/useDayAgenda';
import { useSummary } from '@/components/finance/useSummary';
import { PageSections } from '@/components/layout/PageSections';
import { addDays, brl, brl0, cap, iso, MESES, monthStart, parseMoney, pDate, todayIso } from '@/lib/format';
import type { Tx } from '@/lib/types';

/** Resumo das Finanças: sobra do período, gastos, contas e ganhos lado a lado. */
export default function FinancasResumo() {
  const { ready, month, shiftMonth, people, goals, goalSaved, catOf, goalCat, tx: monthTx } = useFin();
  const S = useSummary();
  const toggle = useBillToggle();
  const [mode, setMode] = useState<'mes' | 'semana'>('mes');
  const today = todayIso();
  const [weekStart, setWeekStart] = useState(() => { const d = new Date(); return addDays(today, -((d.getDay() + 6) % 7)); });
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);

  // Semana: junta os dados dos meses que a semana toca
  const weekEnd = addDays(weekStart, 6);
  const a = pDate(weekStart), b = pDate(weekEnd);
  const A = useDayAgenda(a.getFullYear(), a.getMonth());
  const B = useDayAgenda(b.getFullYear(), b.getMonth());

  const P = useMemo(() => {
    let tx: Tx[], bills: BillView[];
    if (mode === 'mes') { tx = monthTx; bills = S.billViews; }
    else {
      tx = []; bills = [];
      for (let i = 0; i < 7; i++) {
        const ds = addDays(weekStart, i), src = ds.slice(0, 7) === weekStart.slice(0, 7) ? A : B;
        const d = src.days.get(ds);
        if (d) { tx.push(...d.tx); bills.push(...d.bills); }
      }
    }
    const inc = tx.filter((t) => t.type === 'in'), out = tx.filter((t) => t.type === 'out');
    const ti = inc.reduce((s, t) => s + t.amount, 0), to = out.reduce((s, t) => s + t.amount, 0);
    const billV = (x: BillView) => (x.isPaid ? x.paidAmount : x.amount);
    const tb = bills.reduce((s, x) => s + billV(x), 0);
    const byCat = new Map<string, number>();
    out.forEach((t) => byCat.set(t.category_id ?? '', (byCat.get(t.category_id ?? '') ?? 0) + t.amount));
    bills.forEach((x) => byCat.set(x.category_id ?? '', (byCat.get(x.category_id ?? '') ?? 0) + billV(x)));
    const cats = [...byCat.entries()].sort((p, q) => q[1] - p[1]);
    const perPerson = people.map((p) => ({ p, v: inc.filter((t) => t.person_id === p.id).reduce((s, t) => s + t.amount, 0) }));
    return { inc, out, bills, ti, to, tb, cats, perPerson, left: ti - to - tb, paid: bills.filter((x) => x.isPaid).length };
  }, [mode, monthTx, S.billViews, weekStart, A, B, people]);

  if (!ready) return <Loading />;

  const spent = P.to + P.tb;
  const base = Math.max(P.ti, spent) || 1;
  const leftover = Math.max(0, P.ti - spent);
  const label = mode === 'mes' ? `${cap(MESES[month.m])} ${month.y}` : `${a.getDate()} ${MESES[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${MESES[b.getMonth()].slice(0, 3)}`;
  const period = mode === 'mes' ? 'neste mês' : 'nesta semana';
  const shift = (d: number) => (mode === 'mes' ? shiftMonth(d) : setWeekStart(addDays(weekStart, 7 * d)));
  const inPeriod = mode === 'mes' ? today.startsWith(monthStart(month.y, month.m).slice(0, 7)) : today >= weekStart && today <= weekEnd;
  const quickDate = inPeriod ? today : mode === 'mes' ? monthStart(month.y, month.m) : weekStart;

  return (
    <>
      <div className="perbar w">
        <div className="seg">
          <button className={mode === 'mes' ? 'on' : ''} onClick={() => setMode('mes')}>Mês</button>
          <button className={mode === 'semana' ? 'on' : ''} onClick={() => setMode('semana')}>Semana</button>
        </div>
        <button className="rb" onClick={() => shift(-1)} aria-label="Anterior">‹</button>
        <h2 className="pertitle">{label}</h2>
        <button className="rb" onClick={() => shift(1)} aria-label="Próximo">›</button>
      </div>

      <PageSections page="financas" title="o Resumo" sections={[
        { id: 'hero', name: 'Sobra do período', desc: 'Sobra, quanto cada um ganhou, contas, gastos e barra por categoria', size: 'full', node: (
      <section className="card heroF">
        <div className="heroL">
          <div className="mut">Sobra {period}</div>
          <div className="big" style={P.left < 0 ? { color: 'var(--red)' } : undefined}>{brl(P.left)}</div>
          <div className="mut" style={{ marginTop: 8 }}>Ganhos {brl0(P.ti)} − gastos {brl(spent)}</div>
        </div>
        <div className="heroR">
          <div className="tiles" style={{ marginTop: 0 }}>
            {P.perPerson.map(({ p, v }) => <div className="tile" key={p.id}><span>{p.name}</span><b>{brl0(v)}</b></div>)}
            <div className="tile"><span>Contas</span><b>{brl0(P.tb)}</b></div>
            <div className="tile"><span>Gastos</span><b>{brl0(P.to)}</b></div>
          </div>
          <div className="bar">
            {P.cats.map(([id, v]) => <i key={id || 'x'} title={catOf(id || null).name} style={{ width: `${(v / base) * 100}%`, background: catOf(id || null).color }} />)}
          </div>
          <div className="legend">
            {P.cats.map(([id, v]) => <span className="row" style={{ gap: 6 }} key={id || 'x'}><span className="dot" style={{ background: catOf(id || null).color }} />{catOf(id || null).name} <b>{brl0(v)}</b></span>)}
            {leftover > 0 && <span className="row mut" style={{ gap: 6 }}>Sobra <b>{brl0(leftover)}</b></span>}
          </div>
        </div>
      </section>
        ) },
        { id: 'gastos', name: 'Gastos', desc: 'Lançar um gasto rápido e ver os últimos', size: 'third', node: (
        <section className="card">
          <div className="hd"><h2>Gastos</h2><span className="mut">{brl0(P.to)}</span></div>
          <QuickExpense date={quickDate} onMore={() => setSheet(<TxForm preset={{ type: 'out' }} onClose={close} />)} />
          <div style={{ marginTop: 8 }}>
            {P.out.length ? P.out.slice(0, 6).map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />) : <p className="empty">Nenhum gasto avulso {period}.</p>}
            {P.out.length > 6 && <Link href="/app/financas/lancamentos" className="li">Ver todos os {P.out.length} →</Link>}
          </div>
        </section>
        ) },
        { id: 'contas', name: 'Contas', desc: 'Contas do período, com check', size: 'third', node: (
        <section className="card">
          <div className="hd"><h2>Contas {mode === 'mes' ? 'do mês' : 'da semana'}</h2><span className="mut">{P.paid}/{P.bills.length} pagas</span><button className="plus" onClick={() => setSheet(<BillForm onClose={close} />)} aria-label="Nova conta">+</button></div>
          {P.bills.length ? P.bills.map((x) => <BillRow key={x.id + x.month} b={x} onToggle={() => toggle(x)} onEdit={() => setSheet(<BillForm bill={x} onClose={close} />)} />)
            : <p className="empty">{mode === 'mes' ? 'Cadastre suas contas fixas: elas se repetem todo mês.' : 'Nenhuma conta vence nesta semana.'}</p>}
        </section>
        ) },
        { id: 'ganhos', name: 'Ganhos', desc: 'Ganhos do período', size: 'third', node: (
        <section className="card">
          <div className="hd"><h2>Ganhos</h2><span className="mut">{brl0(P.ti)}</span><button className="plus" onClick={() => setSheet(<TxForm preset={{ type: 'in' }} onClose={close} />)} aria-label="Novo ganho">+</button></div>
          {P.inc.length ? P.inc.map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />) : <p className="empty">Nenhum ganho {period}.</p>}
        </section>
        ) },
        { id: 'ondefoi', name: 'Para onde foi', desc: 'Barras com o gasto de cada categoria', size: 'full', node: (
      <section className="card">
        <div className="hd"><h2>Para onde foi</h2><Link href="/app/financas/relatorio" className="tag">Categorias ›</Link></div>
        {P.cats.length ? P.cats.map(([id, v]) => {
          const c = catOf(id || null);
          // mesmo valor de "Valores por categoria": o que entrou menos o que saiu na categoria
          const inc = P.inc.filter((t) => (t.category_id ?? '') === id).reduce((x, t) => x + t.amount, 0);
          const net = Math.round((inc - v) * 100) / 100;
          return (
            <div className="hbar" key={id || 'x'}>
              <span className="row" style={{ gap: 8 }}><span className="dot" style={{ background: c.color }} />{c.name}</span>
              <span className="htrack" style={{ background: c.color + '26' }}><i style={{ width: `${(v / (P.cats[0][1] || 1)) * 100}%`, background: c.color }} /></span>
              <span className={`netv ${net > 0 ? 'pos' : net < 0 ? 'neg' : ''}`}>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</span>
            </div>
          );
        }) : <p className="empty">Nenhum gasto {period}.</p>}
      </section>
        ) },
        { id: 'categorias', name: 'Valores por categoria', desc: 'Resultado (entrou − saiu) de cada categoria', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Valores por categoria</h2><Link href="/app/financas/relatorio" className="tag">Detalhes ›</Link></div>
        {(() => {
          const m = new Map<string, { i: number; o: number }>();
          P.cats.forEach(([id, v]) => m.set(id, { i: 0, o: v }));
          P.inc.forEach((t) => { const k = t.category_id ?? ''; m.set(k, { o: m.get(k)?.o ?? 0, i: (m.get(k)?.i ?? 0) + t.amount }); });
          const rows = [...m.entries()].sort((x, y) => y[1].i + y[1].o - x[1].i - x[1].o);
          return rows.length ? rows.map(([id, v]) => {
            const c = catOf(id || null), net = Math.round((v.i - v.o) * 100) / 100;
            return (
              <div className="li" key={id || 'x'}>
                <span className="dot" style={{ background: c.color }} />
                <span className="t"><div>{c.name}{id === goalCat?.id ? ' (guardado)' : ''}</div></span>
                <span className="vals">
                  <span className={net >= 0 ? 'vin' : 'vout'}><b>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</b></span>
                  {v.i > 0 && v.o > 0 && <span className="vsub">entrou {brl0(v.i)} · saiu {brl0(v.o)}</span>}
                </span>
              </div>
            );
          }) : <p className="empty">Nada lançado {period}.</p>;
        })()}
      </section>
        ) },
        { id: 'metas', name: 'Metas', desc: 'Progresso e botão para guardar', size: 'half', node: (
      <section className="card soon">
        <div className="hd"><h2>Metas</h2><Link href="/app/financas/metas" className="tag">Ver metas ›</Link></div>
        {goals.length ? goals.slice(0, 4).map((g) => (
          <div className="li" key={g.id}>
            <Ring p={(goalSaved[g.id] ?? 0) / g.target} color={g.color} size={56} />
            <div className="t"><div>{g.name}</div><div>{brl0(goalSaved[g.id] ?? 0)} de {brl0(g.target)}</div></div>
            <button className="tag" style={{ padding: '10px 12px' }} onClick={() => setSheet(<TxForm preset={{ type: 'out', toGoal: g.id }} onClose={close} />)}>+ Guardar</button>
          </div>
        )) : <p className="empty">Nenhuma meta ainda.</p>}
      </section>
        ) },
      ]} />
      {sheet}
    </>
  );
}

/** Lançar um gasto sem abrir janela: valor, com o quê, data e categoria. */
function QuickExpense({ date, onMore }: { date: string; onMore: () => void }) {
  const { sb, household, people, me, cats, run } = useFin();
  const usable = cats.filter((c) => !c.is_goals);
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [day, setDay] = useState(date);
  const [cat, setCat] = useState(usable.find((c) => c.name === 'Mercado')?.id ?? usable[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [lastDate, setLastDate] = useState(date);
  if (date !== lastDate) { setLastDate(date); setDay(date); }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const v = parseMoney(amount);
    if (!v) return;
    setBusy(true);
    const ok = await run(sb.from('transactions').insert({
      household_id: household.id, type: 'out', amount: v, date: day || iso(new Date()), description: desc.trim().slice(0, 60),
      person_id: people.find((p) => p.user_id === me.id)?.id ?? people[0]?.id ?? null, category_id: cat,
    }), 'Gasto adicionado');
    setBusy(false);
    if (ok) { setAmount(''); setDesc(''); }
  }

  return (
    <form onSubmit={add} className="qexp">
      <div className="qrow">
        <input className="inp" inputMode="decimal" placeholder="R$ 0,00" aria-label="Valor" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <input className="inp" placeholder="Com o quê (opcional)" aria-label="Com o quê" maxLength={60} value={desc} onChange={(e) => setDesc(e.target.value)} />
      </div>
      <input className="inp" type="date" aria-label="Data" value={day} onChange={(e) => setDay(e.target.value)} style={{ marginBottom: 10 }} />
      <div className="chips">
        {usable.slice(0, 8).map((c) => (
          <button type="button" key={c.id} className={c.id === cat ? 'on' : ''} onClick={() => setCat(c.id)}><span className="dot" style={{ background: c.color }} />{c.name}</button>
        ))}
      </div>
      <button className="go" disabled={busy || !parseMoney(amount)} style={{ marginTop: 0 }}>{busy ? 'Adicionando…' : 'Adicionar gasto'}</button>
      <button type="button" className="ghost" onClick={onMore}>Mais opções (parcelado, subcategoria…)</button>
    </form>
  );
}
