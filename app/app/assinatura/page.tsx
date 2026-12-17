'use client';
import { useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading } from '@/components/finance/ui';

const LABEL: Record<string, string> = {
  trialing: 'Teste grátis', active: 'Ativa', past_due: 'Pagamento pendente', canceled: 'Cancelada', expired: 'Expirada',
};

export default function Assinatura() {
  const { ready, sub, isFree } = useFin();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!ready) return <Loading />;
  if (isFree)
    return (
      <section className="card w" style={{ background: 'linear-gradient(160deg,light-dark(#eefbd2,#1f2612),var(--card) 60%)' }}>
        <div className="mut">Situação</div>
        <div className="big" style={{ fontSize: 36 }}>Grátis para sempre</div>
        <p className="mut">Esta conta tem acesso liberado sem cobrança. Aproveite! 💚</p>
      </section>
    );
  const price = process.env.NEXT_PUBLIC_PLAN_PRICE ?? '19,90';
  const days = sub?.status === 'trialing' ? Math.ceil((new Date(sub.trial_ends_at).getTime() - Date.now()) / 864e5) : null;

  async function subscribe() {
    setBusy(true);
    setMsg('');
    const r = await fetch('/api/billing/checkout', { method: 'POST' });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (j.url) location.href = j.url;
    else setMsg(j.error ?? 'Não foi possível iniciar o pagamento.');
  }

  return (
    <>
      <section className="card">
        <div className="mut">Situação</div>
        <div className="big" style={{ fontSize: 36 }}>{LABEL[sub?.status ?? 'trialing']}</div>
        {days !== null && <p className="mut">{days > 0 ? `Seu teste grátis termina em ${days} ${days === 1 ? 'dia' : 'dias'} (${new Date(sub!.trial_ends_at).toLocaleDateString('pt-BR')}).` : 'Seu teste grátis terminou.'}</p>}
        {sub?.status === 'active' && sub.current_period_end && <p className="mut">Próxima cobrança em {new Date(sub.current_period_end).toLocaleDateString('pt-BR')}.</p>}
      </section>
      <section className="card" style={{ background: 'var(--btn)', color: 'var(--btnInk)' }}>
        <div style={{ opacity: .8 }}>Plano mensal</div>
        <div className="big" style={{ fontSize: 48 }}>R$ {price}<span style={{ fontSize: 18, fontWeight: 500 }}>/mês</span></div>
        <ul style={{ paddingLeft: 20, lineHeight: 1.8 }}>
          <li>Uso ilimitado no celular e no computador</li>
          <li>Inclui a pessoa convidada da casa</li>
          <li>Cancele quando quiser</li>
        </ul>
        {msg && <div className="err" role="alert">{msg}</div>}
        {sub?.status !== 'active' && <button className="go lime" onClick={subscribe} disabled={busy}>{busy ? 'Abrindo…' : 'Assinar'}</button>}
      </section>
    </>
  );
}
