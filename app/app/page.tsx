'use client';
import { useEffect, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading } from '@/components/finance/ui';
import { PageSections } from '@/components/layout/PageSections';
import { useHomeLayout } from '@/components/home/useHomeLayout';
import { WIDGETS } from '@/components/home/widgets';

export default function Hoje() {
  const { ready, month, setMonth, homeMonth, startDay } = useFin();
  const { layout } = useHomeLayout(); // escolhas antigas da tela Hoje (usadas até a página ser editada)
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  // "Hoje" abre no mês da preferência (mês atual, ou o seguinte a partir do dia escolhido)
  const home = homeMonth();
  useEffect(() => { setMonth(home.y, home.m); }, [startDay]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready || month.m !== home.m || month.y !== home.y) return <Loading />;

  const close = () => setSheet(null);

  return (
    <>
      <PageSections page="hoje" title="o Hoje" initial={layout} sections={WIDGETS.map((w) => ({
        id: w.id, name: w.name, desc: `${w.area} · ${w.desc}`, on: w.on, size: w.id === 'dia' ? 'full' : 'half',
        node: <w.C open={setSheet} close={close} />,
      }))} />
      {sheet}
    </>
  );
}
