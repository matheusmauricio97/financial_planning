'use client';
import { useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
import { BillForm } from '@/components/finance/forms';
import { useFin } from '@/components/finance/FinanceProvider';
import { BillRow, Loading, MonthNav, Ring } from '@/components/finance/ui';
import { useBillToggle } from '@/components/finance/useBillToggle';
import { useSummary } from '@/components/finance/useSummary';
import { brl0 } from '@/lib/format';

export default function Contas() {
  const { ready } = useFin();
  const S = useSummary();
  const toggle = useBillToggle();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const close = () => setSheet(null);
  if (!ready) return <Loading />;
  return (
    <>
      <MonthNav />
      <PageSections page="contas" title="Contas" sections={[
        { id: 'pago', name: 'Já pago', desc: 'Quanto já foi pago e quanto falta', size: 'half', node: (
      <section className="card">
        <div className="row">
          <div className="sp"><div className="mut">Já pago</div><div className="big" style={{ fontSize: 40 }}>{brl0(S.paidTotal)}</div><div className="mut">falta {brl0(S.tb - S.paidTotal)} de {brl0(S.tb)}</div></div>
          <Ring p={S.tb ? S.paidTotal / S.tb : 0} color="#34c759" size={86} />
        </div>
      </section>
        ) },
        { id: 'lista', name: 'Contas do mês', desc: 'Lista de contas com check', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Contas do mês</h2><span className="mut">{S.paidCount}/{S.billViews.length} pagas</span><button className="plus" onClick={() => setSheet(<BillForm onClose={close} />)} aria-label="Nova conta">+</button></div>
        {S.billViews.length ? S.billViews.map((b) => <BillRow key={b.id} b={b} onToggle={() => toggle(b)} onEdit={() => setSheet(<BillForm bill={b} onClose={close} />)} />)
          : <p className="empty">Cadastre suas contas fixas: elas se repetem todo mês.</p>}
      </section>
        ) },
      ]} />
      <p className="note w">Toque no círculo para marcar como paga. Toque no nome para editar.</p>
      {sheet}
    </>
  );
}
