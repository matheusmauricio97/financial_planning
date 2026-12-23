'use client';
import { useEffect, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { Loading, Sheet } from '@/components/finance/ui';
import { useHomeLayout } from '@/components/home/useHomeLayout';
import { DEFAULT_LAYOUT, WIDGETS, type LayoutItem } from '@/components/home/widgets';

export default function Hoje() {
  const { ready, month, setMonth, homeMonth, startDay } = useFin();
  const { layout, save, cloud } = useHomeLayout();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [editing, setEditing] = useState(false);
  // "Hoje" abre no mês da preferência (mês atual, ou o seguinte a partir do dia escolhido)
  const home = homeMonth();
  useEffect(() => { setMonth(home.y, home.m); }, [startDay]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready || month.m !== home.m || month.y !== home.y) return <Loading />;

  const close = () => setSheet(null);
  const visible = layout.filter((l) => l.on);

  return (
    <>
      {visible.map((l) => {
        const w = WIDGETS.find((x) => x.id === l.id)!;
        return <w.C key={l.id} open={setSheet} close={close} />;
      })}
      {!visible.length && <section className="card w"><p className="empty">Sua tela está vazia. Toque em “Editar tela” para escolher o que ver.</p></section>}
      <div className="w" style={{ display: 'grid', justifyItems: 'center', gap: 6, marginTop: 4 }}>
        <button className="tag edit" onClick={() => setEditing(true)}>✎ Editar tela</button>
      </div>
      {editing && <EditHome layout={layout} onChange={save} onClose={() => setEditing(false)} cloud={cloud} />}
      {sheet}
    </>
  );
}

function EditHome({ layout, onChange, onClose, cloud }: { layout: LayoutItem[]; onChange: (l: LayoutItem[]) => void; onClose: () => void; cloud: boolean }) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= layout.length) return;
    const l = [...layout];
    [l[i], l[j]] = [l[j], l[i]];
    onChange(l);
  };
  const toggle = (i: number) => onChange(layout.map((x, k) => (k === i ? { ...x, on: !x.on } : x)));
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ marginBottom: 4 }}>Personalizar Hoje</h2>
      <p className="mut" style={{ marginTop: 0 }}>Escolha o que aparece e use as setas para mudar a ordem.</p>
      {!cloud && <div className="err">Por enquanto sua escolha fica salva só neste aparelho. Para valer em todos, rode o arquivo 0005_home_layout.sql no Supabase.</div>}
      {layout.map((l, i) => {
        const w = WIDGETS.find((x) => x.id === l.id)!;
        return (
          <div className={`li editrow ${l.on ? '' : 'off'}`} key={l.id}>
            <button className={`chk ${l.on ? 'on' : ''}`} onClick={() => toggle(i)} aria-label={`${l.on ? 'Esconder' : 'Mostrar'} ${w.name}`}>{l.on ? '✓' : ''}</button>
            <button className="t" onClick={() => toggle(i)}>
              <div>{w.name}</div>
              <div><span className="tag" style={{ marginRight: 6 }}>{w.area}</span><span>{w.desc}</span></div>
            </button>
            <div className="arrows">
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${w.name}`}>↑</button>
              <button onClick={() => move(i, 1)} disabled={i === layout.length - 1} aria-label={`Descer ${w.name}`}>↓</button>
            </div>
          </div>
        );
      })}
      <button className="go" style={{ marginTop: 14 }} onClick={onClose}>Pronto</button>
      <button className="ghost" onClick={() => onChange(DEFAULT_LAYOUT)}>Voltar ao padrão</button>
    </Sheet>
  );
}
