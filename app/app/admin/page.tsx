'use client';
import { useState } from 'react';
import { Customers } from '@/components/admin/Customers';
import { FreeList } from '@/components/admin/FreeList';
import { Overview } from '@/components/admin/Overview';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading } from '@/components/finance/ui';

const TABS = [
  { id: 'geral', label: 'Visão geral' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'gratis', label: 'Grátis' },
] as const;

/** Painel do dono do site. Os dados só saem do banco para administradores. */
export default function Admin() {
  const { ready, isAdmin } = useFin();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('geral');
  if (!ready) return <Loading />;
  if (!isAdmin) return <section className="card w"><h2>Área restrita</h2><p className="mut">Só o administrador do site acessa esta página.</p></section>;
  return (
    <>
      <div className="seg w">{TABS.map((t) => <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}</div>
      {tab === 'geral' && <Overview />}
      {tab === 'clientes' && <Customers />}
      {tab === 'gratis' && <FreeList />}
    </>
  );
}
