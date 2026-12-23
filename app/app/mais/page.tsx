'use client';
import Link from 'next/link';
import { PageSections } from '@/components/layout/PageSections';
import { useCallback, useEffect, useState } from 'react';
import { CategoryForm } from '@/components/finance/forms';
import { effectiveMonth, friendlyDbError, useFin } from '@/components/finance/FinanceProvider';
import { MESES } from '@/lib/format';
import { Loading } from '@/components/finance/ui';
import type { Invite } from '@/lib/types';

export default function Mais() {
  const { ready, sb, household, isOwner, isAdmin, people, cats, subs, me, run, toast, startDay, saveStartDay } = useFin();
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState('');
  const [hName, setHName] = useState('');
  const [delText, setDelText] = useState('');
  const close = () => setSheet(null);

  const loadInvites = useCallback(async () => {
    if (!household.id) return;
    const { data } = await sb.from('invites').select('id,email,token,expires_at,accepted_at').eq('household_id', household.id).is('accepted_at', null).order('created_at', { ascending: false });
    setInvites((data ?? []) as Invite[]);
  }, [sb, household.id]);
  useEffect(() => { loadInvites(); setHName(household.name); }, [loadInvites, household.name]);

  if (!ready) return <Loading />;

  const link = (t: string) => `${location.origin}/convite/${t}`;
  async function invite(e: React.FormEvent) {
    e.preventDefault();
    const v = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast('Digite um e-mail válido.');
    if (v === me.email.toLowerCase()) return toast('Esse é o seu próprio e-mail.');
    const { error } = await sb.from('invites').insert({ household_id: household.id, email: v });
    if (error) return toast(friendlyDbError(error));
    setEmail('');
    await loadInvites();
    toast('Convite criado. Copie o link e envie para a pessoa.');
  }
  async function copy(t: string) {
    try { await navigator.clipboard.writeText(link(t)); toast('Link copiado!'); }
    catch { toast('Não consegui copiar. Segure o link para copiar.'); }
  }

  async function exportAll() {
    const tables = ['people', 'categories', 'subcategories', 'goals', 'transactions', 'bills', 'bill_payments'];
    const out: Record<string, unknown[]> = {};
    for (const t of tables) {
      const rows: unknown[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from(t).select('*').eq('household_id', household.id).range(from, from + 999);
        if (error) return toast(friendlyDbError(error));
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      out[t] = rows;
    }
    const blob = new Blob([JSON.stringify({ exportado_em: new Date().toISOString(), casa: household.name, ...out }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `minhas-financas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function deleteAccount() {
    const { error } = await sb.rpc('delete_my_account');
    if (error) return toast(friendlyDbError(error));
    await sb.auth.signOut();
    location.href = '/';
  }

  return (
    <>
      <PageSections page="mais" title="Mais" sections={[
        { id: 'prefs', name: 'Preferências', desc: 'Mês ao abrir e tema', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Preferências</h2></div>
        <label className="fld"><span>Mês que aparece ao abrir o app</span>
          <select value={startDay} onChange={(e) => saveStartDay(Number(e.target.value))}>
            <option value={1}>Sempre o mês atual</option>
            {Array.from({ length: 30 }, (_, i) => i + 2).map((d) => <option key={d} value={d}>Mês seguinte a partir do dia {d}</option>)}
          </select></label>
        <p className="mut" style={{ fontSize: 14, margin: 0 }}>
          {startDay > 1
            ? `Do dia ${startDay} até o fim do mês, o app já abre no mês seguinte. Hoje (${new Date().getDate()}/${String(new Date().getMonth() + 1).padStart(2, '0')}) ele abre em ${MESES[effectiveMonth(startDay).m]}.`
            : 'Ex.: se seu salário cai no dia 25, escolha “a partir do dia 25” para já planejar o mês seguinte.'}
          {' '}A agenda de hoje continua mostrando o dia de hoje.
        </p>
        <ThemeSelect />
      </section>
        ) },
        { id: 'pessoas', name: 'Pessoas', desc: 'Quem aparece nos lançamentos', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Pessoas</h2></div>
        <p className="mut" style={{ marginTop: 0 }}>Quem aparece no campo “Quem” dos lançamentos.</p>
        {people.map((p, i) => (
          <div className="subed" key={p.id}>
            <input className="inp" defaultValue={p.name} maxLength={30} aria-label={`Pessoa ${i + 1}`}
              onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p.name) run(sb.from('people').update({ name: v }).eq('id', p.id), 'Nome salvo'); }} />
            {!p.user_id && people.length > 1 && <button type="button" aria-label={`Remover ${p.name}`} onClick={() => run(sb.from('people').delete().eq('id', p.id), `${p.name} removido(a)`)}>×</button>}
          </div>
        ))}
        {people.length < 6 && <button className="ghost" onClick={() => run(sb.from('people').insert({ household_id: household.id, name: `Pessoa ${people.length + 1}`, sort: people.length }))}>+ Adicionar pessoa (sem conta)</button>}
      </section>
        ) },
        { id: 'dois', name: 'Finanças a dois', desc: 'Convidar parceiro(a)', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Finanças a dois</h2></div>
        <p className="mut" style={{ marginTop: 0 }}>Convide seu parceiro(a): ele(a) cria uma conta com este e-mail e vocês passam a ver as mesmas finanças.</p>
        <form className="addrow" onSubmit={invite}>
          <input type="email" placeholder="e-mail da pessoa" aria-label="E-mail do convidado" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button>Convidar</button>
        </form>
        {invites.map((iv) => (
          <div className="li" key={iv.id}>
            <span className="t"><div>{iv.email}</div><div>expira em {new Date(iv.expires_at).toLocaleDateString('pt-BR')}</div></span>
            <button className="tag" style={{ padding: '10px 12px' }} onClick={() => copy(iv.token)}>Copiar link</button>
            <button className="tag del" style={{ padding: '10px 12px' }} onClick={async () => { await sb.from('invites').delete().eq('id', iv.id); loadInvites(); }}>Cancelar</button>
          </div>
        ))}
      </section>
        ) },
        { id: 'categorias', name: 'Categorias', desc: 'Editar categorias e subcategorias', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Categorias</h2><button className="plus" onClick={() => setSheet(<CategoryForm onClose={close} />)} aria-label="Nova categoria">+</button></div>
        <p className="mut" style={{ marginTop: 0 }}>Valem para ganhos e gastos. Toque para editar nome, cor e subcategorias.</p>
        {cats.map((c) => {
          const s = subs.filter((x) => x.category_id === c.id);
          return (
            <button className="li" key={c.id} onClick={() => setSheet(<CategoryForm cat={c} onClose={close} />)}>
              <span className="dot" style={{ background: c.color }} />
              <span className="t"><div>{c.name}</div><div>{c.is_goals ? 'Suas metas' : s.length ? s.map((x) => x.name).join(', ') : 'Sem subcategorias'}</div></span>
              <span className="mut" style={{ fontSize: 22 }}>›</span>
            </button>
          );
        })}
      </section>
        ) },
        { id: 'conta', name: 'Sua conta', desc: 'Assinatura, exportar, sair e excluir', size: 'half', node: (
      <section className="card">
        <div className="hd"><h2>Sua conta</h2></div>
        <p className="mut" style={{ marginTop: 0 }}>{me.email}</p>
        {isOwner && (
          <label className="fld"><span>Nome das finanças</span>
            <input value={hName} maxLength={60} onChange={(e) => setHName(e.target.value)}
              onBlur={() => hName.trim() && hName !== household.name && run(sb.from('households').update({ name: hName.trim() }).eq('id', household.id), 'Nome salvo')} /></label>
        )}
        <Link className="ghost" href="/app/assinatura">Assinatura</Link>
        {isAdmin && <Link className="ghost" href="/app/admin"><b>Administração do site</b></Link>}
        <button className="ghost" onClick={exportAll}>Exportar meus dados (JSON)</button>
        <form action="/auth/sair" method="post"><button className="ghost">Sair</button></form>
        <details style={{ marginTop: 14 }}>
          <summary className="del" style={{ cursor: 'pointer', padding: '8px 0' }}>Excluir minha conta</summary>
          <p className="mut" style={{ fontSize: 14 }}>
            Apaga sua conta para sempre{isOwner ? ', junto com todas as finanças desta casa (inclusive para quem foi convidado)' : ''}. Não dá para desfazer. Se quiser, exporte seus dados antes.
          </p>
          <label className="fld"><span>Digite EXCLUIR para confirmar</span><input value={delText} onChange={(e) => setDelText(e.target.value)} autoComplete="off" /></label>
          <button className="go" style={{ background: 'var(--red)', color: '#fff' }} disabled={delText !== 'EXCLUIR'} onClick={deleteAccount}>Excluir conta definitivamente</button>
        </details>
      </section>
        ) },
      ]} />
      <p className="note w"><Link href="/termos">Termos de uso</Link> · <Link href="/privacidade">Política de privacidade</Link></p>
      {sheet}
    </>
  );
}

function ThemeSelect() {
  const [t, setT] = useState('auto');
  useEffect(() => { try { setT(localStorage.getItem('theme') ?? 'auto'); } catch {} }, []);
  const change = (v: string) => {
    setT(v);
    try {
      if (v === 'auto') { localStorage.removeItem('theme'); delete document.documentElement.dataset.theme; }
      else { localStorage.setItem('theme', v); document.documentElement.dataset.theme = v; }
    } catch {}
  };
  return (
    <label className="fld" style={{ marginTop: 14 }}><span>Tema</span>
      <select value={t} onChange={(e) => change(e.target.value)}>
        <option value="auto">Automático (igual ao aparelho)</option>
        <option value="dark">Escuro</option>
        <option value="light">Claro</option>
      </select></label>
  );
}
