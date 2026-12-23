'use client';
import { useEffect, useReducer, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { Sheet } from '@/components/finance/ui';

/** Largura de um bloco no computador (no celular tudo fica em uma coluna). */
export type Size = 'full' | 'half' | 'third';
const SIZES: Size[] = ['full', 'half', 'third'];
const SIZE_LABEL: Record<Size, string> = { full: 'Inteiro', half: 'Metade', third: '1/3' };

export type Section = { id: string; name: string; desc?: string; size?: Size; on?: boolean; node: React.ReactNode };
export type LayoutItem = { id: string; on: boolean; size: Size };

/* ---------- onde fica salvo: cópia local (aparece na hora) + conta (vale em todos os aparelhos) ---------- */
type Store = { uid: string; pages: Record<string, LayoutItem[]> };
let store: Store | null = null;
let loadedFor = '';
let cloudOk = true;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
const LKEY = (uid: string) => `page-layouts:${uid}`;

function getStore(uid: string): Store {
  if (!store || store.uid !== uid) {
    let pages: Record<string, LayoutItem[]> = {};
    try { const v = JSON.parse(localStorage.getItem(LKEY(uid)) ?? 'null'); if (v && typeof v === 'object' && !Array.isArray(v)) pages = v; } catch {}
    store = { uid, pages };
  }
  return store;
}
function saveLocal(s: Store) { try { localStorage.setItem(LKEY(s.uid), JSON.stringify(s.pages)); } catch {} }

export function normalize(saved: unknown, defs: Section[]): LayoutItem[] {
  const known = new Map(defs.map((d) => [d.id, d]));
  const out: LayoutItem[] = [];
  (Array.isArray(saved) ? saved : []).forEach((s) => {
    if (!s || typeof s !== 'object') return;
    const it = s as Partial<LayoutItem>;
    if (!it.id || !known.has(it.id) || out.some((o) => o.id === it.id)) return;
    out.push({ id: it.id, on: it.on !== false, size: SIZES.includes(it.size as Size) ? (it.size as Size) : known.get(it.id)!.size ?? 'full' });
  });
  defs.forEach((d) => { if (!out.some((o) => o.id === d.id)) out.push({ id: d.id, on: d.on !== false, size: d.size ?? 'full' }); });
  return out;
}

/** Arrumação salva de uma página (ordem, o que aparece e largura de cada bloco). */
export function usePageLayout(page: string) {
  const { sb, me } = useFin();
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => { listeners.add(force); return () => { listeners.delete(force); }; }, []);
  useEffect(() => {
    if (!me.id || loadedFor === me.id) return;
    loadedFor = me.id;
    sb.from('profiles').select('page_layouts').eq('id', me.id).maybeSingle().then(({ data, error }) => {
      if (error) { cloudOk = false; return emit(); }
      const v = (data as { page_layouts?: unknown } | null)?.page_layouts;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const s = getStore(me.id);
        s.pages = { ...(v as Record<string, LayoutItem[]>) };
        saveLocal(s);
      }
      emit();
    });
  }, [sb, me.id]);

  const s = me.id ? getStore(me.id) : null;
  const push = () => {
    if (!s) return;
    saveLocal(s);
    emit();
    clearTimeout(timer);
    timer = setTimeout(() => {
      sb.from('profiles').update({ page_layouts: s.pages }).eq('id', s.uid).then(({ error }) => { if (error) { cloudOk = false; emit(); } });
    }, 600);
  };
  return {
    saved: s?.pages[page],
    save: (items: LayoutItem[]) => { if (s) { s.pages = { ...s.pages, [page]: items }; push(); } },
    reset: () => { if (s) { const p = { ...s.pages }; delete p[page]; s.pages = p; push(); } },
    cloud: cloudOk,
  };
}

/** Agrupa blocos seguidos da mesma largura em colunas (estilo Bento), sem buracos. */
function groups(items: (LayoutItem & { node: React.ReactNode; idx: number })[]) {
  const out: { size: Size; items: typeof items }[] = [];
  items.forEach((it) => {
    const last = out[out.length - 1];
    if (it.size !== 'full' && last && last.size === it.size) last.items.push(it);
    else out.push({ size: it.size, items: [it] });
  });
  return out;
}

/**
 * Página com blocos que a pessoa pode reordenar, esconder e mudar de largura.
 * `initial` é usado enquanto a página nunca foi editada (ex.: escolhas antigas da tela Hoje).
 */
export function PageSections({ page, title, sections, initial }: { page: string; title: string; sections: Section[]; initial?: unknown }) {
  const { saved, save, reset, cloud } = usePageLayout(page);
  const [editing, setEditing] = useState(false);
  const layout = normalize(saved ?? initial, sections);
  const byId = new Map(sections.map((s) => [s.id, s]));
  const visible = layout.filter((l) => l.on && byId.get(l.id)?.node).map((l, idx) => ({ ...l, node: byId.get(l.id)!.node, idx }));

  return (
    <>
      <div className="pgrid w">
        {groups(visible).map((g) => {
          const cols = g.size === 'full' ? 1 : g.size === 'half' ? 2 : 3;
          const stacks = Array.from({ length: Math.min(cols, g.items.length) }, (_, c) => g.items.filter((_, i) => i % cols === c));
          return (
            <div className={`pgrow c${cols}`} key={g.items[0].id}>
              {stacks.map((st, c) => (
                <div className="pstack" key={c}>
                  {st.map((it) => <div className="pitem" key={it.id} style={{ order: it.idx }}>{it.node}</div>)}
                </div>
              ))}
            </div>
          );
        })}
        {!visible.length && <section className="card"><p className="empty">Esta página está vazia. Toque em “Editar página” para escolher o que ver.</p></section>}
      </div>
      <div className="w editbar">
        <button className="tag edit" onClick={() => setEditing(true)}>✎ Editar página</button>
      </div>
      {editing && <EditPage title={title} layout={layout} sections={byId} onChange={save} onReset={reset} onClose={() => setEditing(false)} cloud={cloud} />}
    </>
  );
}

function EditPage({ title, layout, sections, onChange, onReset, onClose, cloud }: {
  title: string; layout: LayoutItem[]; sections: Map<string, Section>; onChange: (l: LayoutItem[]) => void; onReset: () => void; onClose: () => void; cloud: boolean;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= layout.length) return;
    const l = [...layout];
    [l[i], l[j]] = [l[j], l[i]];
    onChange(l);
  };
  const set = (i: number, p: Partial<LayoutItem>) => onChange(layout.map((x, k) => (k === i ? { ...x, ...p } : x)));
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ marginBottom: 4 }}>Arrumar {title}</h2>
      <p className="mut" style={{ marginTop: 0 }}>Escolha o que aparece, mude a ordem com as setas e a largura de cada bloco no computador.</p>
      {!cloud && <div className="err">Por enquanto sua arrumação fica salva só neste aparelho. Para valer em todos, rode o arquivo 0008_page_layouts.sql no Supabase.</div>}
      {layout.map((l, i) => {
        const s = sections.get(l.id)!;
        return (
          <div className={`editrow2 ${l.on ? '' : 'off'}`} key={l.id}>
            <div className="li editrow" style={{ borderTop: 0, paddingBottom: 6 }}>
              <button className={`chk ${l.on ? 'on' : ''}`} onClick={() => set(i, { on: !l.on })} aria-label={`${l.on ? 'Esconder' : 'Mostrar'} ${s.name}`}>{l.on ? '✓' : ''}</button>
              <button className="t" onClick={() => set(i, { on: !l.on })}>
                <div>{s.name}</div>
                {s.desc && <div>{s.desc}</div>}
              </button>
              <div className="arrows">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${s.name}`}>↑</button>
                <button onClick={() => move(i, 1)} disabled={i === layout.length - 1} aria-label={`Descer ${s.name}`}>↓</button>
              </div>
            </div>
            {l.on && (
              <div className="seg sizeseg" role="group" aria-label={`Largura de ${s.name}`}>
                {SIZES.map((z) => <button key={z} className={l.size === z ? 'on' : ''} onClick={() => set(i, { size: z })}>{SIZE_LABEL[z]}</button>)}
              </div>
            )}
          </div>
        );
      })}
      <p className="note" style={{ textAlign: 'left', margin: '12px 0 0' }}>No celular os blocos ficam um embaixo do outro, na ordem escolhida.</p>
      <button className="go" style={{ marginTop: 14 }} onClick={onClose}>Pronto</button>
      <button className="ghost" onClick={onReset}>Voltar ao padrão</button>
    </Sheet>
  );
}
