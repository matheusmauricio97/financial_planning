'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { BillForm, TxForm } from '@/components/finance/forms';
import { BillRow, Loading, MonthNav, Ring, TxRow, type BillView } from '@/components/finance/ui';
import { useBillToggle } from '@/components/finance/useBillToggle';
import { useSummary } from '@/components/finance/useSummary';
import { brl, brl0, MESES } from '@/lib/format';
import type { Tx } from '@/lib/types';

export default function FinancasResumo() {
  const { ready, month, people, me, goals, goalSaved, catOf, tx } = useFin();
  const S = useSummary();
  const toggle = useBillToggle();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);
  if (!ready) return <Loading />;

  const h = new Date().getHours();
  const hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const myName = people.find((p) => p.user_id === me.id)?.name;
  const spent = S.to + S.tb;
  const base = Math.max(S.ti, spent) || 1;
  const pend = S.billViews.filter((b) => !b.isPaid).slice(0, 3);

  // Valores por categoria (receita e gasto lado a lado)
  const byCat = new Map<string, { i: number; o: number }>();
  S.outCats.forEach((r) => byCat.set(r.id, { i: 0, o: r.total }));
  S.inCats.forEach((r) => byCat.set(r.id, { o: byCat.get(r.id)?.o ?? 0, i: r.total }));
  const catRows = [...byCat.entries()].sort((a, b) => b[1].i + b[1].o - a[1].i - a[1].o);
  const last: Tx[] = tx.slice(0, 4);

  return (
    <>
      <section className="card w">
        <div className="mut">{hi}{myName ? `, ${myName}` : ''} · {MESES[month.m]} de {month.y}</div>
        <div className="mut" style={{ marginTop: 14 }}>Sobra neste mês</div>
        <div className="big" style={S.left < 0 ? { color: 'var(--red)' } : undefined}>{brl(S.left)}</div>
        <div className="mut" style={{ marginTop: 6 }}>Receita {brl0(S.ti)} − gasto {brl(spent)}</div>
        <div className="tiles">
          {S.perPerson.map(({ p, in: v }) => <div className="tile" key={p.id}><span>{p.name} ganhou</span><b>{brl0(v)}</b></div>)}
          <div className="tile"><span>Contas</span><b>{brl0(S.tb)}</b></div>
          <div className="tile"><span>Gastos avulsos</span><b>{brl0(S.to)}</b></div>
        </div>
        <div className="bar">{S.outCats.map((r) => <i key={r.id || 'x'} title={catOf(r.id || null).name} style={{ width: `${(r.total / base) * 100}%`, background: catOf(r.id || null).color }} />)}</div>
        <div className="legend">{S.outCats.slice(0, 5).map((r) => <span className="row" style={{ gap: 6 }} key={r.id || 'x'}><span className="dot" style={{ background: catOf(r.id || null).color }} />{catOf(r.id || null).name} <b>{brl0(r.total)}</b></span>)}</div>
      </section>

      <MonthNav />

      <section className="card">
        <div className="hd"><h2>Valores por categoria</h2><Link href="/app/financas/relatorio" className="tag" style={{ padding: '8px 12px' }}>Detalhes →</Link></div>
        {catRows.length ? catRows.map(([id, v]) => {
          const c = catOf(id || null);
          return (
            <div className="li" key={id || 'x'}>
              <span className="dot" style={{ background: c.color }} />
              <span className="t"><div>{c.name}</div></span>
              {/* Resultado = entrou − saiu, igual ao Relatório */}
              {(() => {
                const net = Math.round((v.i - v.o) * 100) / 100;
                return (
                  <span className="vals">
                    <span className={net >= 0 ? 'vin' : 'vout'}><b>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</b></span>
                    {v.i > 0 && v.o > 0 && <span className="vsub">entrou {brl0(v.i)} · saiu {brl0(v.o)}</span>}
                  </span>
                );
              })()}
            </div>
          );
        }) : <p className="empty">Nada lançado neste mês.</p>}
      </section>

      <section className="card">
        <div className="hd"><h2>Próximas contas</h2><span className="mut">{S.paidCount}/{S.billViews.length} pagas</span></div>
        {pend.length ? pend.map((b: BillView) => <BillRow key={b.id} b={b} onToggle={() => toggle(b)} onEdit={() => setSheet(<BillForm bill={b} onClose={close} />)} />)
          : <p className="empty">{S.billViews.length ? 'Tudo pago neste mês. 🎉' : 'Nenhuma conta fixa cadastrada.'}</p>}
        <Link href="/app/financas/contas" className="li">Ver todas →</Link>
      </section>

      <section className="card" style={{ background: 'linear-gradient(160deg,light-dark(#eefbd2,#1f2612),var(--card) 55%)' }}>
        <div className="hd"><h2>Metas</h2><Link href="/app/financas/metas" className="tag" style={{ padding: '8px 12px' }}>Ver metas →</Link></div>
        {goals.length ? goals.slice(0, 3).map((g) => (
          <div className="li" key={g.id}><Ring p={(goalSaved[g.id] ?? 0) / g.target} color={g.color} size={58} /><div className="t"><div>{g.name}</div><div>{brl0(goalSaved[g.id] ?? 0)} de {brl0(g.target)}</div></div></div>
        )) : <p className="empty">Nenhuma meta ainda.</p>}
      </section>

      <section className="card">
        <div className="hd"><h2>Últimos lançamentos</h2><button className="plus" onClick={() => setSheet(<TxForm onClose={close} />)} aria-label="Novo lançamento">+</button></div>
        {last.length ? last.map((t) => <TxRow key={t.id} t={t} onClick={() => setSheet(<TxForm tx={t} onClose={close} />)} />) : <p className="empty">Nada lançado neste mês.</p>}
      </section>
      {sheet}
    </>
  );
}
