'use client';
import { useEffect, useMemo, useState } from 'react';
import { PageSections } from '@/components/layout/PageSections';
import { friendlyDbError, useFin } from '@/components/finance/FinanceProvider';
import { BillForm, TxForm } from '@/components/finance/forms';
import { Loading, Sheet } from '@/components/finance/ui';
import { useSummary } from '@/components/finance/useSummary';
import { brl, brl0, cap, DIAS, MESES, pDate, pad } from '@/lib/format';
import type { Bill, Tx } from '@/lib/types';

/** Um item do relatório: lançamento ou conta fixa. */
type Item = {
  key: string;
  type: 'in' | 'out';
  amount: number;
  date: string;
  title: string;
  catId: string;
  subKey: string; // id da subcategoria, 'g:'+id da meta, ou '' (sem subcategoria)
  subName: string;
  personId: string | null;
  note?: string; // parcela, conta paga/pendente…
  tx?: Tx;
  bill?: Bill;
};
type SubGroup = { key: string; name: string; in: number; out: number; items: Item[] };
type CatGroup = { id: string; in: number; out: number; subs: SubGroup[]; count: number };

const TX_COLS = 'id,type,amount,date,description,person_id,category_id,subcategory_id,goal_id,group_id,installment_n,installment_of,repeat_kind';

export default function Relatorio() {
  const { ready, sb, household, month, shiftMonth, tx, bills, catOf, subOf, goals, personOf, toast } = useFin();
  const S = useSummary();
  const [period, setPeriod] = useState<'mes' | 'ano'>('mes');
  const [year, setYear] = useState(month.y);
  const [view, setView] = useState<'all' | 'in' | 'out'>('all');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<{ cat: string; sub: string } | null>(null);
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [yearData, setYearData] = useState<{ tx: Tx[]; pays: { bill_id: string; month: string; amount: number }[] } | null>(null);
  const [reload, setReload] = useState(0);

  // Ano: busca todos os lançamentos e contas pagas do ano (em páginas de 1000)
  useEffect(() => {
    if (period !== 'ano' || !household.id) return;
    let alive = true;
    setYearData(null);
    (async () => {
      const all: Tx[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('transactions').select(TX_COLS).eq('household_id', household.id)
          .gte('date', `${year}-01-01`).lt('date', `${year + 1}-01-01`).order('date', { ascending: false }).range(from, from + 999);
        if (error) return toast(friendlyDbError(error));
        all.push(...((data ?? []) as Tx[]).map((t) => ({ ...t, amount: Number(t.amount) })));
        if (!data || data.length < 1000) break;
      }
      const { data: pays, error } = await sb.from('bill_payments').select('bill_id,month,amount').eq('household_id', household.id)
        .gte('month', `${year}-01-01`).lt('month', `${year + 1}-01-01`);
      if (error) return toast(friendlyDbError(error));
      if (alive) setYearData({ tx: all, pays: (pays ?? []).map((p) => ({ ...p, amount: Number(p.amount) })) });
    })();
    return () => { alive = false; };
  }, [period, year, household.id, sb, toast, reload]);

  const items = useMemo<Item[]>(() => {
    const goalName = (id: string | null) => goals.find((g) => g.id === id)?.name;
    const subInfo = (sub: string | null, goal: string | null) =>
      goal ? { subKey: `g:${goal}`, subName: goalName(goal) ?? 'Meta' } : sub && subOf(sub) ? { subKey: sub, subName: subOf(sub)!.name } : { subKey: '', subName: 'Sem subcategoria' };
    const fromTx = (t: Tx): Item => ({
      key: t.id, type: t.type, amount: t.amount, date: t.date, tx: t, personId: t.person_id, catId: t.category_id ?? '',
      title: t.description || goalName(t.goal_id) || subOf(t.subcategory_id)?.name || catOf(t.category_id).name,
      note: t.installment_of ? `${t.repeat_kind === 'm' ? 'mês ' : 'parcela '}${t.installment_n}/${t.installment_of}` : undefined,
      ...subInfo(t.subcategory_id, t.goal_id),
    });
    const fromBill = (b: Bill, amount: number, date: string, paid: boolean): Item => ({
      key: `${b.id}:${date}`, type: 'out', amount, date, bill: b, personId: b.person_id, catId: b.category_id ?? '', title: b.name,
      note: `conta fixa · ${paid ? 'paga' : 'pendente'}`, ...subInfo(b.subcategory_id, b.goal_id),
    });
    if (period === 'mes') {
      const last = new Date(month.y, month.m + 1, 0).getDate();
      return [
        ...tx.map(fromTx),
        ...S.billViews.map((b) => fromBill(b, b.isPaid ? b.paidAmount : b.amount, `${month.y}-${pad(month.m + 1)}-${pad(Math.min(b.due_day, last))}`, b.isPaid)),
      ];
    }
    if (!yearData) return [];
    const bmap = new Map(bills.map((b) => [b.id, b]));
    return [
      ...yearData.tx.map(fromTx),
      ...yearData.pays.filter((p) => bmap.has(p.bill_id)).map((p) => {
        const b = bmap.get(p.bill_id)!;
        const [y, m] = p.month.split('-').map(Number);
        return fromBill(b, p.amount, `${y}-${pad(m)}-${pad(Math.min(b.due_day, new Date(y, m, 0).getDate()))}`, true);
      }),
    ];
  }, [period, tx, S.billViews, month, yearData, bills, goals, subOf, catOf]);

  const groups = useMemo<CatGroup[]>(() => {
    const cats = new Map<string, CatGroup & { subMap: Map<string, SubGroup> }>();
    for (const it of items) {
      if (view !== 'all' && it.type !== view) continue;
      const g = cats.get(it.catId) ?? { id: it.catId, in: 0, out: 0, subs: [], count: 0, subMap: new Map() };
      const s = g.subMap.get(it.subKey) ?? { key: it.subKey, name: it.subName, in: 0, out: 0, items: [] };
      g[it.type] += it.amount;
      s[it.type] += it.amount;
      s.items.push(it);
      g.count++;
      g.subMap.set(it.subKey, s);
      cats.set(it.catId, g);
    }
    return [...cats.values()]
      .map(({ subMap, ...g }) => ({
        ...g,
        subs: [...subMap.values()]
          .map((s) => ({ ...s, items: s.items.sort((a, b) => b.date.localeCompare(a.date)) }))
          .sort((a, b) => (a.key === '' ? 1 : b.key === '' ? -1 : b.in + b.out - a.in - a.out)),
      }))
      .sort((a, b) => b.in + b.out - a.in - a.out);
  }, [items, view]);

  if (!ready) return <Loading />;

  const totIn = groups.reduce((s, g) => s + g.in, 0);
  const totOut = groups.reduce((s, g) => s + g.out, 0);
  const mx = Math.max(...groups.map((g) => g.in + g.out), 1);
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const loadingYear = period === 'ano' && !yearData;

  const det = detail && groups.find((g) => g.id === detail.cat)?.subs.find((s) => s.key === detail.sub);
  const closeEdit = () => { setSheet(null); setReload((r) => r + 1); };
  const edit = (it: Item) => {
    setDetail(null);
    if (it.tx) setSheet(<TxForm tx={it.tx} onClose={closeEdit} />);
    else if (it.bill) setSheet(<BillForm bill={it.bill} onClose={closeEdit} />);
  };

  // Resultado = entrou − saiu (verde se sobrou, vermelho se faltou)
  const Amounts = ({ i, o }: { i: number; o: number }) => {
    const net = Math.round((i - o) * 100) / 100;
    return (
      <span className="vals">
        <span className={net >= 0 ? 'vin' : 'vout'}><b>{net > 0 ? '+ ' : net < 0 ? '− ' : ''}{brl0(Math.abs(net))}</b></span>
        {i > 0 && o > 0 && <span className="vsub">entrou {brl0(i)} · saiu {brl0(o)}</span>}
      </span>
    );
  };

  return (
    <>
      <div className="seg w">
        <button className={period === 'mes' ? 'on' : ''} onClick={() => setPeriod('mes')}>Mês</button>
        <button className={period === 'ano' ? 'on' : ''} onClick={() => { setYear(month.y); setPeriod('ano'); }}>Ano</button>
      </div>
      <div className="month w">
        <button className="rb" onClick={() => (period === 'mes' ? shiftMonth(-1) : setYear(year - 1))} aria-label="Anterior">‹</button>
        <h2>{period === 'mes' ? `${cap(MESES[month.m])} ${month.y}` : year}</h2>
        <button className="rb" onClick={() => (period === 'mes' ? shiftMonth(1) : setYear(year + 1))} aria-label="Próximo">›</button>
      </div>

      <PageSections page="relatorio" title="o Relatório" sections={[
        { id: 'numeros', name: 'Números do período', desc: 'Ganhos, gastos, saldo e categorias', size: 'full', node: (
      <div className="tiles" style={{ margin: 0 }}>
        <div className="tile"><span>Ganhos</span><b style={{ color: 'var(--green)' }}>{brl0(totIn)}</b></div>
        <div className="tile"><span>Gastos</span><b>{brl0(totOut)}</b></div>
        <div className="tile"><span>Saldo</span><b style={totIn - totOut < 0 ? { color: 'var(--red)' } : undefined}>{brl0(totIn - totOut)}</b></div>
        <div className="tile"><span>Categorias</span><b>{groups.length}</b></div>
      </div>

        ) },
        { id: 'categorias', name: 'Por categoria', desc: 'Categorias, subcategorias e cada lançamento', size: 'full', node: (
      <section className="card">
        <div className="hd"><h2>Por categoria</h2></div>
        <div className="chips">
          {([['all', 'Tudo'], ['in', 'Ganhos'], ['out', 'Gastos']] as const).map(([k, l]) => (
            <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>
          ))}
        </div>
        {loadingYear ? <p className="empty">Carregando o ano…</p> : groups.length ? groups.map((g) => {
          const c = catOf(g.id || null), isOpen = open.has(g.id);
          return (
            <div key={g.id || 'none'} className="rcat">
              <button className="li" onClick={() => toggle(g.id)} aria-expanded={isOpen}>
                <span className="dot" style={{ background: c.color }} />
                <span className="t">
                  <div>{c.name} <span className="mut" style={{ fontWeight: 400 }}>{isOpen ? '⌄' : '›'}</span></div>
                  <div><span className="rbar" style={{ background: c.color + '33' }}><i style={{ width: `${((g.in + g.out) / mx) * 100}%`, background: c.color }} /></span><span>{g.count} {g.count === 1 ? 'lançamento' : 'lançamentos'}</span></div>
                </span>
                <Amounts i={g.in} o={g.out} />
              </button>
              {isOpen && (
                <div className="rsubs">
                  {g.subs.map((s) => (
                    <button className="li" key={s.key || 'none'} onClick={() => setDetail({ cat: g.id, sub: s.key })}>
                      <span className="t"><div className={s.key ? '' : 'mut'}>{s.name}</div><div><span>{s.items.length} {s.items.length === 1 ? 'lançamento' : 'lançamentos'} · ver detalhes</span></div></span>
                      <Amounts i={s.in} o={s.out} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        }) : <p className="empty">Nada lançado {period === 'mes' ? 'neste mês' : 'neste ano'}.</p>}
      </section>
        ) },
      ]} />
      <p className="note w">Toque numa categoria para ver as subcategorias, e numa subcategoria para ver cada lançamento.{period === 'ano' ? ' No ano, contas fixas entram só nos meses em que foram pagas.' : ''}</p>

      {det && detail && (
        <Sheet onClose={() => setDetail(null)}>
          <h2 style={{ marginBottom: 4 }}>{catOf(detail.cat || null).name} › {det.name}</h2>
          <p className="mut" style={{ marginTop: 0 }}>{period === 'mes' ? `${cap(MESES[month.m])} ${month.y}` : year}</p>
          <div className="tiles" style={{ marginTop: 0, gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>
            <div className="tile"><span>Ganhos</span><b style={{ color: 'var(--green)' }}>{brl0(det.in)}</b></div>
            <div className="tile"><span>Gastos</span><b>{brl0(det.out)}</b></div>
            <div className="tile"><span>Saldo</span><b>{brl0(det.in - det.out)}</b></div>
          </div>
          <div style={{ marginTop: 10 }}>
            {det.items.map((it) => {
              const d = pDate(it.date);
              return (
                <button className="li" key={it.key} onClick={() => edit(it)}>
                  <span className="dot" style={{ background: it.type === 'in' ? '#8aab7b' : 'var(--red)' }} />
                  <span className="t">
                    <div>{it.title}</div>
                    <div><span>{DIAS[d.getDay()]}., {d.getDate()}/{pad(d.getMonth() + 1)}{personOf(it.personId) ? ` · ${personOf(it.personId)!.name}` : ''}{it.note ? ` · ${it.note}` : ''}</span></div>
                  </span>
                  <span className="v" style={it.type === 'in' ? { color: 'var(--green)' } : undefined}>{it.type === 'in' ? '+' : '−'} {brl(it.amount)}</span>
                </button>
              );
            })}
          </div>
          <p className="note" style={{ margin: '10px 0 0' }}>Toque num lançamento para editar.</p>
          <button className="ghost" onClick={() => setDetail(null)}>Fechar</button>
        </Sheet>
      )}
      {sheet}
    </>
  );
}

