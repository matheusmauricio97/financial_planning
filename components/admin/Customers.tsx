'use client';
import { useCallback, useEffect, useState } from 'react';
import { friendlyDbError, useFin } from '@/components/finance/FinanceProvider';
import { Sheet } from '@/components/finance/ui';
import { stateOf } from './states';

type Row = {
  id: string; email: string; name: string | null; created_at: string; last_sign_in_at: string | null; confirmed: boolean;
  household_id: string | null; household: string | null; is_owner: boolean; state: string | null;
  trial_ends_at: string | null; current_period_end: string | null; members: number; tx_count: number; last_tx_at: string | null;
};
const PAGE = 50;
const dt = (s: string | null) => (s ? new Date(s).toLocaleDateString('pt-BR') : '—');
const ago = (s: string | null) => {
  if (!s) return 'nunca';
  const d = Math.floor((Date.now() - new Date(s).getTime()) / 864e5);
  return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`;
};

export function Customers() {
  const { sb, me, toast } = useFin();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [stateF, setStateF] = useState('all');
  const [sel, setSel] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (query: string, p: number) => {
    setLoading(true);
    const { data, error } = await sb.rpc('admin_customers', { q: query.trim(), lim: PAGE, off: p * PAGE });
    setLoading(false);
    if (error) return toast(error.message.includes('admin_customers') ? 'Falta rodar 0004_admin_dashboard.sql no Supabase.' : friendlyDbError(error));
    setRows((data?.rows ?? []) as Row[]);
    setTotal(data?.total ?? 0);
  }, [sb, toast]);

  useEffect(() => {
    const t = setTimeout(() => load(q, page), 300);
    return () => clearTimeout(t);
  }, [q, page, load]);

  const shown = rows.filter((r) => stateF === 'all' || r.state === stateF);

  async function extend(r: Row, days: number) {
    if (!r.household_id) return;
    const { data, error } = await sb.rpc('admin_extend_trial', { h: r.household_id, days });
    if (error) return toast(friendlyDbError(error));
    toast(`Teste de ${r.email} vai até ${dt(data as string)}`);
    setSel(null);
    load(q, page);
  }
  async function makeFree(r: Row) {
    const { error } = await sb.from('free_access').insert({ email: r.email.toLowerCase(), note: 'Liberado pelo painel', granted_by: me.id });
    if (error && !error.message.includes('duplicate')) return toast(friendlyDbError(error));
    toast(`${r.email} agora usa grátis para sempre`);
    setSel(null);
    load(q, page);
  }
  async function copy(t: string) {
    try { await navigator.clipboard.writeText(t); toast('E-mail copiado'); } catch { toast(t); }
  }

  return (
    <>
      <section className="card w">
        <div className="hd"><h2>Clientes</h2><span className="mut">{total}</span></div>
        <input className="inp" type="search" placeholder="Buscar por e-mail ou nome" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label="Buscar clientes" />
        <div className="chips" style={{ marginTop: 12 }}>
          {['all', 'active', 'trialing', 'free', 'past_due', 'trial_expired', 'canceled'].map((s) => (
            <button key={s} className={stateF === s ? 'on' : ''} onClick={() => setStateF(s)}>{s === 'all' ? 'Todos' : stateOf(s).label}</button>
          ))}
        </div>
        {loading && !rows.length ? <p className="empty">Carregando…</p> : shown.length ? shown.map((r) => (
          <button className="li" key={r.id} onClick={() => setSel(r)}>
            <span className="dot" style={{ background: stateOf(r.state).color }} />
            <span className="t">
              <div>{r.name || r.email}</div>
              <div><span>{r.name ? `${r.email} · ` : ''}desde {dt(r.created_at)} · entrou {ago(r.last_sign_in_at)}{!r.confirmed ? ' · e-mail não confirmado' : ''}</span></div>
            </span>
            <span className="tag" style={{ background: stateOf(r.state).color + '22', color: stateOf(r.state).color, fontWeight: 600 }}>{stateOf(r.state).label}</span>
          </button>
        )) : <p className="empty">Nenhum cliente encontrado.</p>}
        {total > PAGE && (
          <div className="row" style={{ marginTop: 12 }}>
            <button className="tag" style={{ padding: '10px 14px' }} disabled={page === 0} onClick={() => setPage(page - 1)}>‹ Anteriores</button>
            <span className="sp mut" style={{ textAlign: 'center', fontSize: 14 }}>{page * PAGE + 1}–{Math.min((page + 1) * PAGE, total)} de {total}</span>
            <button className="tag" style={{ padding: '10px 14px' }} disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Próximos ›</button>
          </div>
        )}
      </section>

      {sel && (
        <Sheet onClose={() => setSel(null)}>
          <h2>{sel.name || sel.email}</h2>
          <div className="tag" style={{ background: stateOf(sel.state).color + '22', color: stateOf(sel.state).color, fontWeight: 600, marginBottom: 12 }}>{stateOf(sel.state).label}</div>
          {[
            ['E-mail', `${sel.email}${sel.confirmed ? '' : ' (não confirmado)'}`],
            ['Cadastro', dt(sel.created_at)],
            ['Último acesso', `${dt(sel.last_sign_in_at)} (${ago(sel.last_sign_in_at)})`],
            ['Finanças', `${sel.household ?? '—'}${sel.is_owner ? ' (dono)' : ' (convidado)'} · ${sel.members} ${sel.members === 1 ? 'pessoa' : 'pessoas'}`],
            ['Lançamentos', `${sel.tx_count} · último ${ago(sel.last_tx_at)}`],
            ...(sel.state === 'trialing' || sel.state === 'trial_expired' ? [['Teste até', dt(sel.trial_ends_at)]] : []),
            ...(sel.current_period_end ? [['Assinatura até', dt(sel.current_period_end)]] : []),
          ].map(([k, v]) => <div className="li" key={k}><span className="t"><div className="mut" style={{ fontWeight: 400 }}>{k}</div></span><span style={{ textAlign: 'right' }}>{v}</span></div>)}
          <button className="ghost" onClick={() => copy(sel.email)}>Copiar e-mail</button>
          {sel.household_id && sel.state !== 'free' && sel.state !== 'active' && (
            <div className="row" style={{ gap: 8 }}>
              <button className="ghost" onClick={() => extend(sel, 7)}>+7 dias de teste</button>
              <button className="ghost" onClick={() => extend(sel, 30)}>+30 dias de teste</button>
            </div>
          )}
          {sel.state !== 'free' && <button className="go" style={{ marginTop: 8 }} onClick={() => makeFree(sel)}>Dar grátis para sempre</button>}
          <button className="ghost" onClick={() => setSel(null)}>Fechar</button>
        </Sheet>
      )}
    </>
  );
}
