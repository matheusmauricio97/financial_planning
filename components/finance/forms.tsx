'use client';
import { useState } from 'react';
import { addMonths, brl, GCOL, GREY, monthLabel, monthStart, moneyInput, PAL, parseMoney, todayIso } from '@/lib/format';
import type { Bill, Category, Goal, Tx, TxType } from '@/lib/types';
import { useFin } from './FinanceProvider';
import { ConfirmButton, Sheet } from './ui';

/* ------------------------------------------------------------------ */
/* Seletor de categoria + subcategoria (ou meta, na categoria Metas)   */
/* ------------------------------------------------------------------ */
type Pick = { catId: string | null; subId: string | null; goalId: string | null };

function CategoryPicker({ value, onChange, type }: { value: Pick; onChange: (p: Pick) => void; type?: TxType }) {
  const { cats, subs, goals, catOf, sb, household, refresh, toast } = useFin();
  const [adding, setAdding] = useState<'' | 'cat' | 'sub'>('');
  const [text, setText] = useState('');
  const cat = catOf(value.catId);
  const mySubs = subs.filter((s) => s.category_id === value.catId);

  async function add() {
    const v = text.trim().slice(0, 30);
    if (!v) return;
    if (adding === 'cat') {
      const found = cats.find((c) => c.name.toLowerCase() === v.toLowerCase());
      if (found) onChange({ catId: found.id, subId: null, goalId: null });
      else {
        const { data, error } = await sb.from('categories').insert({ household_id: household.id, name: v, color: PAL[cats.length % PAL.length], sort: cats.length }).select('id').single();
        if (error) return toast(error.message);
        await refresh();
        onChange({ catId: data.id, subId: null, goalId: null });
      }
    } else if (value.catId) {
      const found = mySubs.find((s) => s.name.toLowerCase() === v.toLowerCase());
      if (found) onChange({ ...value, subId: found.id });
      else {
        const { data, error } = await sb.from('subcategories').insert({ household_id: household.id, category_id: value.catId, name: v, sort: mySubs.length }).select('id').single();
        if (error) return toast(error.message);
        await refresh();
        onChange({ ...value, subId: data.id });
      }
    }
    setAdding('');
    setText('');
  }

  const addRow = (ph: string) => (
    <div className="addrow">
      <input autoFocus placeholder={ph} aria-label={ph} maxLength={30} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
      <button type="button" onClick={add}>Adicionar</button>
    </div>
  );

  return (
    <>
      <div className="fld"><span>Categoria</span></div>
      <div className="chips">
        {cats.map((c) => (
          <button type="button" key={c.id} className={c.id === value.catId ? 'on' : ''} onClick={() => { setAdding(''); onChange({ catId: c.id, subId: null, goalId: null }); }}>
            <span className="dot" style={{ background: c.color }} />{c.name}
          </button>
        ))}
        <button type="button" className="nw" onClick={() => { setAdding('cat'); setText(''); }}>+ Categoria</button>
      </div>
      {adding === 'cat' && addRow('Nome da nova categoria')}
      {value.catId && (cat.is_goals ? (
        <>
          <div className="fld"><span>Qual meta? {type === 'in' ? '(receita = tirar da meta)' : type === 'out' ? '(gasto = guardar na meta)' : ''}</span></div>
          <div className="chips">
            {goals.length ? goals.map((g) => (
              <button type="button" key={g.id} className={g.id === value.goalId ? 'on' : ''} onClick={() => onChange({ ...value, subId: null, goalId: g.id })}>{g.name}</button>
            )) : <span className="mut">Crie uma meta na aba Metas.</span>}
          </div>
        </>
      ) : (
        <>
          <div className="fld"><span>Subcategoria de {cat.name} (opcional)</span></div>
          <div className="chips">
            {mySubs.map((s) => (
              <button type="button" key={s.id} className={s.id === value.subId ? 'on' : ''} onClick={() => onChange({ ...value, subId: value.subId === s.id ? null : s.id })}>{s.name}</button>
            ))}
            <button type="button" className="nw" onClick={() => { setAdding('sub'); setText(''); }}>+ Subcategoria</button>
          </div>
          {adding === 'sub' && addRow('Nome da nova subcategoria')}
        </>
      ))}
    </>
  );
}

const defaultCat = (cats: Category[], name: string) => cats.find((c) => c.name === name)?.id ?? cats[0]?.id ?? null;

/* ------------------------------------------------------------------ */
/* Lançamento (receita/gasto), com parcelado e todo mês                */
/* ------------------------------------------------------------------ */
export type TxPreset = { type?: TxType; toGoal?: string | 'first' };

export function TxForm({ tx, preset, onClose }: { tx?: Tx; preset?: TxPreset; onClose: () => void }) {
  const { sb, household, people, cats, goals, goalCat, catOf, month, run, toast } = useFin();
  const isNew = !tx;
  const startDate = (() => {
    const t = todayIso();
    const ms = monthStart(month.y, month.m);
    return t.slice(0, 7) === ms.slice(0, 7) ? t : ms;
  })();
  const goalPreset = preset?.toGoal ? (preset.toGoal === 'first' ? goals[0]?.id ?? null : preset.toGoal) : null;
  const [type, setType] = useState<TxType>(tx?.type ?? preset?.type ?? 'out');
  const [amount, setAmount] = useState(moneyInput(tx?.amount));
  const [date, setDate] = useState(tx?.date ?? startDate);
  const [desc, setDesc] = useState(tx?.description ?? '');
  const [person, setPerson] = useState(tx?.person_id ?? people[0]?.id ?? '');
  const [pick, setPick] = useState<Pick>(
    tx ? { catId: tx.category_id, subId: tx.subcategory_id, goalId: tx.goal_id }
      : preset?.toGoal && goalCat ? { catId: goalCat.id, subId: null, goalId: goalPreset }
      : { catId: defaultCat(cats, (preset?.type ?? 'out') === 'in' ? 'Trabalho' : 'Mercado'), subId: null, goalId: null },
  );
  const [rep, setRep] = useState<'1' | 'p' | 'm'>('1');
  const [repN, setRepN] = useState('12');
  const [repTotal, setRepTotal] = useState(true);
  const [scope, setScope] = useState<'one' | 'next'>('one');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const isGoal = catOf(pick.catId).is_goals;
  const title = isNew ? (isGoal ? (type === 'in' ? 'Tirar da meta' : 'Guardar na meta') : type === 'in' ? 'Nova receita' : 'Novo gasto') : 'Editar lançamento';
  const amt = parseMoney(amount);
  const N = Math.round(Number(repN)) || 0;
  const parcel = rep === 'p' && repTotal ? amt / Math.max(N, 1) : amt;
  const total = rep === 'p' && repTotal ? amt : amt * N;

  const payload = () => ({
    household_id: household.id,
    type,
    amount: amt,
    date,
    description: desc.trim().slice(0, 60),
    person_id: person || null,
    category_id: pick.catId,
    subcategory_id: isGoal ? null : pick.subId,
    goal_id: isGoal ? pick.goalId : null,
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!amt || amt <= 0) return setErr('Informe um valor maior que zero.');
    if (!date) return setErr('Informe a data.');
    if (isGoal && !pick.goalId) return setErr('Escolha qual meta.');
    setBusy(true);
    const base = payload();
    let ok = false;
    if (isNew && rep !== '1') {
      if (!(N >= 2 && N <= 120)) { setBusy(false); return setErr('Escolha de 2 a 120 meses.'); }
      const group = crypto.randomUUID();
      const p = rep === 'p' && repTotal ? Math.floor((amt / N) * 100) / 100 : amt;
      const last = rep === 'p' && repTotal ? Math.round((amt - p * (N - 1)) * 100) / 100 : amt;
      const rows = Array.from({ length: N }, (_, k) => ({
        ...base, amount: k === N - 1 ? last : p, date: addMonths(date, k),
        group_id: group, installment_n: k + 1, installment_of: N, repeat_kind: rep,
      }));
      ok = await run(sb.from('transactions').insert(rows), `${N} lançamentos criados, até ${monthLabel(addMonths(date, N - 1))}`,
        async () => { await sb.from('transactions').delete().eq('group_id', group); });
    } else if (isNew) {
      const id = crypto.randomUUID();
      ok = await run(sb.from('transactions').insert({ ...base, id }), 'Lançamento adicionado',
        async () => { await sb.from('transactions').delete().eq('id', id); });
    } else {
      const { household_id: _h, ...upd } = base;
      ok = await run(sb.from('transactions').update(upd).eq('id', tx.id));
      if (ok && tx.group_id && scope === 'next') {
        const { date: _d, ...rest } = upd;
        ok = await run(sb.from('transactions').update(rest).eq('group_id', tx.group_id).gt('installment_n', tx.installment_n ?? 0), 'Parcelas seguintes atualizadas');
      }
    }
    setBusy(false);
    if (ok) onClose();
  }

  async function removeOne() {
    if (!tx) return;
    const { id: _i, ...rest } = tx;
    onClose();
    await run(sb.from('transactions').delete().eq('id', tx.id), 'Lançamento excluído',
      async () => { await sb.from('transactions').insert({ ...rest, id: tx.id, household_id: household.id }); });
  }
  async function removeNext() {
    if (!tx?.group_id) return;
    const { data: rows, error } = await sb.from('transactions').select('*').eq('group_id', tx.group_id).gte('installment_n', tx.installment_n ?? 1);
    if (error) return toast(error.message);
    onClose();
    await run(sb.from('transactions').delete().eq('group_id', tx.group_id).gte('installment_n', tx.installment_n ?? 1), `${rows?.length ?? 0} lançamentos excluídos`,
      async () => { await sb.from('transactions').insert(rows ?? []); });
  }

  const [nextCount] = useState(() => (tx?.installment_of && tx.installment_n ? tx.installment_of - tx.installment_n : 0));

  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{title}</h2>
        {err && <div className="err" role="alert">{err}</div>}
        <div className="seg" style={{ marginBottom: 14 }}>
          <button type="button" className={type === 'out' ? 'on' : ''} onClick={() => setType('out')}>Gasto</button>
          <button type="button" className={type === 'in' ? 'on' : ''} onClick={() => setType('in')}>Receita</button>
        </div>
        <div className="two">
          <label className="fld"><span>{rep === 'p' ? (repTotal ? 'Valor total (R$)' : 'Valor da parcela (R$)') : rep === 'm' ? 'Valor por mês (R$)' : 'Valor (R$)'}</span>
            <input inputMode="decimal" required placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus={isNew} /></label>
          <label className="fld"><span>{rep === 'p' ? '1ª parcela' : rep === 'm' ? 'Começa em' : 'Data'}</span>
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>

        {isNew ? (
          <>
            <div className="fld"><span>Repetição</span></div>
            <div className="seg" style={{ marginBottom: 10 }}>
              <button type="button" className={rep === '1' ? 'on' : ''} onClick={() => setRep('1')}>Uma vez</button>
              <button type="button" className={rep === 'p' ? 'on' : ''} onClick={() => setRep('p')}>Parcelado</button>
              <button type="button" className={rep === 'm' ? 'on' : ''} onClick={() => setRep('m')}>Todo mês</button>
            </div>
            {rep !== '1' && (
              <div className="rpbox">
                <label className="fld"><span>{rep === 'p' ? 'Número de parcelas' : 'Por quantos meses'}</span>
                  <input type="number" min={2} max={120} inputMode="numeric" value={repN} onChange={(e) => setRepN(e.target.value)} /></label>
                {rep === 'p' && (
                  <>
                    <div className="fld"><span>O valor digitado é</span></div>
                    <div className="chips" style={{ marginBottom: 8 }}>
                      <button type="button" className={repTotal ? 'on' : ''} onClick={() => setRepTotal(true)}>O total da compra</button>
                      <button type="button" className={repTotal ? '' : 'on'} onClick={() => setRepTotal(false)}>O valor de cada parcela</button>
                    </div>
                  </>
                )}
                <p className="rpinfo">{amt && N >= 2 && date ? `${N}x de ${brl(parcel)} = ${brl(total)} · de ${monthLabel(date)} a ${monthLabel(addMonths(date, N - 1))}` : 'Preencha o valor para ver o resumo'}</p>
              </div>
            )}
          </>
        ) : tx?.group_id ? (
          <>
            <p className="rpinfo">Parcela {tx.installment_n} de {tx.installment_of}{nextCount ? ` · ainda faltam ${nextCount}` : ''}</p>
            {nextCount > 0 && (
              <>
                <div className="fld"><span>Aplicar mudanças em</span></div>
                <div className="seg" style={{ marginBottom: 14 }}>
                  <button type="button" className={scope === 'one' ? 'on' : ''} onClick={() => setScope('one')}>Só nesta</button>
                  <button type="button" className={scope === 'next' ? 'on' : ''} onClick={() => setScope('next')}>Nesta e nas próximas</button>
                </div>
              </>
            )}
          </>
        ) : null}

        <label className="fld"><span>Com o quê (opcional)</span><input maxLength={60} value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        {people.length > 0 && (
          <label className="fld"><span>Quem</span>
            <select value={person} onChange={(e) => setPerson(e.target.value)}>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
        )}
        <CategoryPicker value={pick} onChange={setPick} type={type} />
        <button className="go" disabled={busy}>{busy ? 'Salvando…' : isNew ? 'Adicionar' : 'Salvar'}</button>
        {!isNew && (tx?.group_id && nextCount > 0 ? (
          <>
            <ConfirmButton label="Excluir só esta" onConfirm={removeOne} />
            <ConfirmButton label={`Excluir esta e as próximas (${nextCount + 1})`} onConfirm={removeNext} />
          </>
        ) : <ConfirmButton label="Excluir" onConfirm={removeOne} />)}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Conta fixa                                                          */
/* ------------------------------------------------------------------ */
export function BillForm({ bill, onClose }: { bill?: Bill; onClose: () => void }) {
  const { sb, household, people, cats, catOf, run } = useFin();
  const isNew = !bill;
  const [name, setName] = useState(bill?.name ?? '');
  const [amount, setAmount] = useState(moneyInput(bill?.amount));
  const [day, setDay] = useState(String(bill?.due_day ?? 10));
  const [person, setPerson] = useState(bill?.person_id ?? people[0]?.id ?? '');
  const [pick, setPick] = useState<Pick>(bill ? { catId: bill.category_id, subId: bill.subcategory_id, goalId: bill.goal_id } : { catId: defaultCat(cats, 'Contas e assinaturas'), subId: null, goalId: null });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const isGoal = catOf(pick.catId).is_goals;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseMoney(amount), d = Math.round(Number(day));
    if (!name.trim()) return setErr('Dê um nome para a conta.');
    if (!amt) return setErr('Informe um valor maior que zero.');
    if (!(d >= 1 && d <= 31)) return setErr('O vencimento deve ser um dia de 1 a 31.');
    if (isGoal && !pick.goalId) return setErr('Escolha qual meta.');
    setBusy(true);
    const row = { name: name.trim().slice(0, 40), amount: amt, due_day: d, person_id: person || null, category_id: pick.catId, subcategory_id: isGoal ? null : pick.subId, goal_id: isGoal ? pick.goalId : null };
    const ok = isNew
      ? await run(sb.from('bills').insert({ ...row, household_id: household.id }), 'Conta adicionada')
      : await run(sb.from('bills').update(row).eq('id', bill.id), 'Conta salva');
    setBusy(false);
    if (ok) onClose();
  }

  async function remove() {
    if (!bill) return;
    onClose();
    // Arquiva (mantém o histórico dos meses já pagos)
    await run(sb.from('bills').update({ active: false }).eq('id', bill.id), 'Conta excluída',
      async () => { await sb.from('bills').update({ active: true }).eq('id', bill.id); });
  }

  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{isNew ? 'Nova conta fixa' : 'Editar conta'}</h2>
        {err && <div className="err" role="alert">{err}</div>}
        <label className="fld"><span>Nome</span><input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Internet" autoFocus={isNew} /></label>
        <div className="two">
          <label className="fld"><span>Valor (R$)</span><input inputMode="decimal" required placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="fld"><span>Vence dia</span><input type="number" min={1} max={31} required value={day} onChange={(e) => setDay(e.target.value)} /></label>
        </div>
        {people.length > 0 && (
          <label className="fld"><span>Quem paga</span>
            <select value={person} onChange={(e) => setPerson(e.target.value)}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        )}
        <CategoryPicker value={pick} onChange={setPick} />
        <button className="go" disabled={busy}>{busy ? 'Salvando…' : isNew ? 'Adicionar' : 'Salvar'}</button>
        {!isNew && <ConfirmButton label="Excluir conta" onConfirm={remove} />}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Meta                                                                */
/* ------------------------------------------------------------------ */
export function GoalForm({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { sb, household, goals, goalCat, run } = useFin();
  const isNew = !goal;
  const y = new Date().getFullYear() + 1;
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(moneyInput(goal?.target));
  const [initial, setInitial] = useState(moneyInput(goal?.initial_saved));
  const [due, setDue] = useState(goal?.due_month.slice(0, 7) ?? `${y}-12`);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const t = parseMoney(target);
    if (!name.trim()) return setErr('Dê um nome para a meta.');
    if (!t) return setErr('Informe quanto quer juntar.');
    if (!/^\d{4}-\d{2}$/.test(due)) return setErr('Informe até quando (mês e ano).');
    if (goals.some((g) => g.id !== goal?.id && g.name.toLowerCase() === name.trim().toLowerCase())) return setErr('Já existe uma meta com esse nome.');
    setBusy(true);
    const row = { name: name.trim().slice(0, 40), target: t, initial_saved: parseMoney(initial), due_month: `${due}-01` };
    const ok = isNew
      ? await run(sb.from('goals').insert({ ...row, household_id: household.id, color: GCOL[goals.length % GCOL.length] }), 'Meta criada')
      : await run(sb.from('goals').update(row).eq('id', goal.id), 'Meta salva');
    setBusy(false);
    if (ok) onClose();
  }

  async function remove() {
    if (!goal) return;
    onClose();
    await run(sb.from('goals').delete().eq('id', goal.id), 'Meta excluída');
  }

  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{isNew ? 'Nova meta' : 'Editar meta'}</h2>
        {err && <div className="err" role="alert">{err}</div>}
        <label className="fld"><span>Nome</span><input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Reserva de emergência" autoFocus={isNew} /></label>
        <div className="two">
          <label className="fld"><span>Quanto quer juntar</span><input inputMode="decimal" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder="0,00" /></label>
          <label className="fld"><span>Já tinha guardado antes</span><input inputMode="decimal" value={initial} onChange={(e) => setInitial(e.target.value)} placeholder="0,00" /></label>
        </div>
        <label className="fld"><span>Até quando</span><input type="month" required value={due} onChange={(e) => setDue(e.target.value)} /></label>
        <p className="mut" style={{ fontSize: 14, marginTop: 0 }}>A meta vira uma opção na categoria “{goalCat?.name ?? 'Metas'}” ao lançar. O que você guardar por lá soma aqui sozinho.</p>
        <button className="go" disabled={busy}>{busy ? 'Salvando…' : isNew ? 'Criar meta' : 'Salvar'}</button>
        {!isNew && <ConfirmButton label="Excluir meta" onConfirm={remove} />}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Categoria + subcategorias                                           */
/* ------------------------------------------------------------------ */
export function CategoryForm({ cat, onClose }: { cat?: Category; onClose: () => void }) {
  const { sb, household, cats, subs, run, toast } = useFin();
  const isNew = !cat;
  const orig = subs.filter((s) => s.category_id === cat?.id);
  const [name, setName] = useState(cat?.name ?? '');
  const [color, setColor] = useState(cat?.color ?? PAL[cats.length % PAL.length]);
  const [list, setList] = useState(orig.map((s) => ({ id: s.id as string | null, name: s.name })));
  const [newSub, setNewSub] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const addSub = () => {
    const v = newSub.trim().slice(0, 30);
    if (v && !list.some((s) => s.name.toLowerCase() === v.toLowerCase())) setList([...list, { id: null, name: v }]);
    setNewSub('');
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim().slice(0, 30);
    if (!n) return setErr('Dê um nome para a categoria.');
    if (cats.some((c) => c.id !== cat?.id && c.name.toLowerCase() === n.toLowerCase())) return setErr('Já existe uma categoria com esse nome.');
    const clean = list.map((s) => ({ ...s, name: s.name.trim().slice(0, 30) })).filter((s) => s.name);
    if (new Set(clean.map((s) => s.name.toLowerCase())).size !== clean.length) return setErr('Há subcategorias com o mesmo nome.');
    setBusy(true);
    let catId = cat?.id;
    if (isNew) {
      const { data, error } = await sb.from('categories').insert({ household_id: household.id, name: n, color, sort: cats.length }).select('id').single();
      if (error) { setBusy(false); return setErr(error.message); }
      catId = data.id;
    } else {
      const { error } = await sb.from('categories').update({ name: n, color }).eq('id', cat.id);
      if (error) { setBusy(false); return setErr(error.message); }
    }
    if (!cat?.is_goals) {
      const keep = new Set(clean.filter((s) => s.id).map((s) => s.id));
      const removed = orig.filter((s) => !keep.has(s.id)).map((s) => s.id);
      if (removed.length) await sb.from('subcategories').delete().in('id', removed);
      // renomeia em duas etapas para não colidir com nomes trocados
      const renamed = clean.filter((s) => s.id && orig.find((o) => o.id === s.id)?.name !== s.name);
      for (const s of renamed) await sb.from('subcategories').update({ name: `~${s.id}` }).eq('id', s.id!);
      for (const s of renamed) await sb.from('subcategories').update({ name: s.name }).eq('id', s.id!);
      const added = clean.map((s, i) => ({ ...s, i })).filter((s) => !s.id);
      if (added.length) {
        const { error } = await sb.from('subcategories').insert(added.map((s) => ({ household_id: household.id, category_id: catId, name: s.name, sort: s.i })));
        if (error) toast(error.message);
      }
    }
    await run(Promise.resolve({ error: null }), isNew ? 'Categoria criada' : 'Categoria salva');
    setBusy(false);
    onClose();
  }

  async function remove() {
    if (!cat) return;
    const outros = cats.find((c) => c.name === 'Outros' && c.id !== cat.id && !c.is_goals);
    onClose();
    if (outros) {
      await sb.from('transactions').update({ category_id: outros.id, subcategory_id: null }).eq('category_id', cat.id);
      await sb.from('bills').update({ category_id: outros.id, subcategory_id: null }).eq('category_id', cat.id);
    }
    await run(sb.from('categories').delete().eq('id', cat.id), outros ? `“${cat.name}” excluída. Lançamentos foram para Outros` : `“${cat.name}” excluída`);
  }

  return (
    <Sheet onClose={onClose}>
      <form onSubmit={save}>
        <h2>{isNew ? 'Nova categoria' : 'Editar categoria'}</h2>
        {err && <div className="err" role="alert">{err}</div>}
        <label className="fld"><span>Nome</span><input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Pets" autoFocus={isNew} /></label>
        <div className="fld"><span>Cor</span></div>
        <div className="chips">
          {PAL.map((p) => <button type="button" key={p} className={`sw ${p === color ? 'on' : ''}`} style={{ background: p }} onClick={() => setColor(p)} aria-label="Escolher cor" />)}
        </div>
        {cat?.is_goals ? (
          <p className="mut">As opções desta categoria são as suas metas: cada meta criada aparece aqui sozinha.</p>
        ) : (
          <>
            <div className="fld"><span>Subcategorias</span></div>
            {list.length ? list.map((s, j) => (
              <div className="subed" key={s.id ?? `n${j}`}>
                <input value={s.name} maxLength={30} aria-label="Subcategoria" onChange={(e) => setList(list.map((x, k) => (k === j ? { ...x, name: e.target.value } : x)))} />
                <button type="button" aria-label={`Remover ${s.name}`} onClick={() => setList(list.filter((_, k) => k !== j))}>×</button>
              </div>
            )) : <p className="empty" style={{ marginTop: 0 }}>Nenhuma ainda. Adicione abaixo.</p>}
            <div className="addrow">
              <input placeholder="Nova subcategoria" aria-label="Nova subcategoria" maxLength={30} value={newSub} onChange={(e) => setNewSub(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSub())} />
              <button type="button" onClick={addSub}>Adicionar</button>
            </div>
          </>
        )}
        <button className="go" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button>
        {!isNew && !cat.is_goals && cat.name !== 'Outros' && cats.length > 1 && <ConfirmButton label="Excluir categoria" onConfirm={remove} />}
        <button type="button" className="ghost" onClick={onClose}>Cancelar</button>
      </form>
    </Sheet>
  );
}

export const greyIfMissing = (c?: string) => c ?? GREY;
