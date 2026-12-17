'use client';
import { useEffect, useState } from 'react';
import { friendlyDbError, useFin } from '@/components/finance/FinanceProvider';
import { brl, brl0, MESES } from '@/lib/format';
import { planPrice, STATES, stateOf } from './states';

type Dash = {
  users_total: number; users_7d: number; users_30d: number; users_unconfirmed: number; active_users_7d: number;
  households_total: number; shared_households: number; status: Record<string, number>; trials_ending_7d: number;
  tx_total: number; tx_30d: number; active_households_30d: number; bills_total: number; goals_total: number;
  revenue_month: number; revenue_prev_month: number; revenue_total: number; failed_30d: number;
  signups_by_month: { m: string; n: number }[]; revenue_by_month: { m: string; v: number }[];
  recent_payments: { amount: number; status: string; at: string; household: string | null; email: string | null }[];
};

const mLabel = (m: string) => `${MESES[Number(m.slice(5)) - 1].slice(0, 3)}/${m.slice(2, 4)}`;

function Bars({ data, fmt, color }: { data: { m: string; v: number }[]; fmt: (v: number) => string; color: string }) {
  const mx = Math.max(...data.map((d) => d.v), 1);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.length},minmax(0,1fr))`, gap: 6, alignItems: 'end', height: 170 }}>
      {data.map((d) => (
        <div key={d.m} style={{ display: 'grid', gap: 4, justifyItems: 'center', alignSelf: 'stretch', alignContent: 'end' }} title={`${mLabel(d.m)}: ${fmt(d.v)}`}>
          <span style={{ fontSize: 11, color: 'var(--mut)' }}>{d.v ? fmt(d.v) : ''}</span>
          <i style={{ display: 'block', width: '100%', height: `${Math.max((d.v / mx) * 120, d.v ? 4 : 2)}px`, background: d.v ? color : 'var(--line)', borderRadius: 6 }} />
          <span style={{ fontSize: 11, color: 'var(--mut)' }}>{mLabel(d.m).slice(0, 3)}</span>
        </div>
      ))}
    </div>
  );
}

export function Overview() {
  const { sb } = useFin();
  const [d, setD] = useState<Dash | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    sb.rpc('admin_dashboard').then(({ data, error }) => {
      if (error) setErr(error.message.includes('admin_dashboard') ? 'Falta rodar supabase/migrations/0004_admin_dashboard.sql no Supabase.' : friendlyDbError(error));
      else setD(data as Dash);
    });
  }, [sb]);
  if (err) return <section className="card w"><div className="err">{err}</div></section>;
  if (!d) return <div className="loading w">Carregando números…</div>;

  const st = d.status ?? {};
  const paying = (st.active ?? 0) + (st.past_due ?? 0);
  const mrr = paying * planPrice();
  const conv = paying + (st.trial_expired ?? 0) + (st.canceled ?? 0) ? paying / (paying + (st.trial_expired ?? 0) + (st.canceled ?? 0)) : 0;
  const revDiff = d.revenue_prev_month ? (d.revenue_month - d.revenue_prev_month) / d.revenue_prev_month : null;
  const totalH = Object.values(st).reduce((a, b) => a + b, 0) || 1;
  const order = ['active', 'past_due', 'trialing', 'free', 'trial_expired', 'canceled', 'expired'];

  return (
    <>
      <section className="card w">
        <div className="mut">Receita recorrente estimada</div>
        <div className="big">{brl(mrr)}<span style={{ fontSize: 18, fontWeight: 500 }}>/mês</span></div>
        <div className="mut" style={{ marginTop: 6 }}>{paying} {paying === 1 ? 'casa pagante' : 'casas pagantes'} × R$ {process.env.NEXT_PUBLIC_PLAN_PRICE ?? '19,90'}</div>
        <div className="tiles">
          <div className="tile"><span>Clientes</span><b>{d.users_total}</b></div>
          <div className="tile"><span>Novos (30 dias)</span><b>{d.users_30d}</b></div>
          <div className="tile"><span>Recebido no mês</span><b>{brl0(d.revenue_month)}</b></div>
          <div className="tile"><span>Conversão teste → pago</span><b>{Math.round(conv * 100)}%</b></div>
        </div>
      </section>

      <section className="card">
        <div className="hd"><h2>Situação das casas</h2><span className="mut">{d.households_total}</span></div>
        <div className="bar" style={{ marginTop: 4 }}>{order.filter((k) => st[k]).map((k) => <i key={k} style={{ width: `${(st[k] / totalH) * 100}%`, background: STATES[k].color }} title={STATES[k].label} />)}</div>
        {order.filter((k) => st[k]).map((k) => (
          <div className="li" key={k}><span className="dot" style={{ background: stateOf(k).color }} /><span className="t"><div>{stateOf(k).label}</div></span><b>{st[k]}</b></div>
        ))}
        {d.trials_ending_7d > 0 && <p className="okmsg" style={{ marginTop: 12 }}>{d.trials_ending_7d} {d.trials_ending_7d === 1 ? 'teste acaba' : 'testes acabam'} nos próximos 7 dias.</p>}
      </section>

      <section className="card">
        <div className="hd"><h2>Pagamentos</h2></div>
        <div className="tiles t2" style={{ marginTop: 0 }}>
          <div className="tile"><span>Este mês</span><b>{brl0(d.revenue_month)}</b></div>
          <div className="tile"><span>Mês passado</span><b>{brl0(d.revenue_prev_month)}</b></div>
          <div className="tile"><span>Total recebido</span><b>{brl0(d.revenue_total)}</b></div>
          <div className="tile"><span>Falhas (30 dias)</span><b style={d.failed_30d ? { color: 'var(--red)' } : undefined}>{d.failed_30d}</b></div>
        </div>
        {revDiff !== null && <p className="mut" style={{ fontSize: 14 }}>{revDiff >= 0 ? '▲' : '▼'} {Math.abs(Math.round(revDiff * 100))}% em relação ao mês passado</p>}
        <div className="fld" style={{ marginTop: 14 }}><span>Últimos pagamentos</span></div>
        {d.recent_payments.length ? d.recent_payments.map((p, i) => (
          <div className="li" key={i}>
            <span className="t"><div>{p.email ?? p.household ?? '—'}</div><div>{new Date(p.at).toLocaleDateString('pt-BR')} · {{ paid: 'pago', pending: 'pendente', failed: 'falhou', refunded: 'reembolsado' }[p.status] ?? p.status}</div></span>
            <span className="v" style={{ color: p.status === 'paid' ? 'var(--green)' : p.status === 'failed' ? 'var(--red)' : undefined }}>{brl(Number(p.amount))}</span>
          </div>
        )) : <p className="empty">Nenhum pagamento ainda. Eles aparecem aqui quando a cobrança for ligada.</p>}
      </section>

      <section className="card">
        <div className="hd"><h2>Novos cadastros por mês</h2></div>
        <Bars data={d.signups_by_month.map((x) => ({ m: x.m, v: x.n }))} fmt={(v) => String(v)} color="#4f8bdc" />
      </section>

      <section className="card">
        <div className="hd"><h2>Receita por mês</h2></div>
        <Bars data={d.revenue_by_month.map((x) => ({ m: x.m, v: Number(x.v) }))} fmt={(v) => brl0(v).replace('R$', '').trim()} color="#4f8a3e" />
      </section>

      <section className="card">
        <div className="hd"><h2>Uso do app</h2></div>
        <div className="tiles t2" style={{ marginTop: 0 }}>
          <div className="tile"><span>Entraram (7 dias)</span><b>{d.active_users_7d}</b></div>
          <div className="tile"><span>Casas ativas (30 dias)</span><b>{d.active_households_30d}</b></div>
          <div className="tile"><span>Lançamentos (30 dias)</span><b>{d.tx_30d}</b></div>
          <div className="tile"><span>Lançamentos no total</span><b>{d.tx_total}</b></div>
          <div className="tile"><span>Casas a dois</span><b>{d.shared_households}</b></div>
          <div className="tile"><span>E-mail não confirmado</span><b>{d.users_unconfirmed}</b></div>
          <div className="tile"><span>Contas fixas</span><b>{d.bills_total}</b></div>
          <div className="tile"><span>Metas criadas</span><b>{d.goals_total}</b></div>
        </div>
      </section>
      <p className="note w">“Receita recorrente estimada” = casas pagantes × preço do plano. “Recebido” vem dos pagamentos registrados pelo provedor.</p>
    </>
  );
}
