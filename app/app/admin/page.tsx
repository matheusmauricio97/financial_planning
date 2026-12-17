'use client';
import { useCallback, useEffect, useState } from 'react';
import { friendlyDbError, useFin } from '@/components/finance/FinanceProvider';
import { ConfirmButton, Loading } from '@/components/finance/ui';

type Free = { email: string; note: string | null; created_at: string };

/** Painel do dono do site: quem usa grátis para sempre. */
export default function Admin() {
  const { ready, sb, isAdmin, me, toast } = useFin();
  const [list, setList] = useState<Free[]>([]);
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('free_access').select('email,note,created_at').order('created_at', { ascending: false });
    if (error) toast(friendlyDbError(error));
    setList((data ?? []) as Free[]);
  }, [sb, toast]);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  if (!ready) return <Loading />;
  if (!isAdmin)
    return <section className="card w"><h2>Área restrita</h2><p className="mut">Só o administrador do site acessa esta página.</p></section>;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const v = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast('Digite um e-mail válido.');
    setBusy(true);
    const { error } = await sb.from('free_access').insert({ email: v, note: note.trim().slice(0, 100) || null, granted_by: me.id });
    setBusy(false);
    if (error) return toast(friendlyDbError(error).replace('um item com esse nome', 'esse e-mail na lista'));
    setEmail('');
    setNote('');
    toast(`${v} agora usa grátis para sempre`);
    load();
  }
  async function remove(v: string) {
    const { error } = await sb.from('free_access').delete().eq('email', v);
    if (error) return toast(friendlyDbError(error));
    toast(`${v} removido. Volta a seguir o teste grátis/assinatura.`);
    load();
  }

  return (
    <>
      <section className="card">
        <div className="hd"><h2>Grátis para sempre</h2></div>
        <p className="mut" style={{ marginTop: 0 }}>
          Quem estiver nesta lista nunca paga, mesmo que ainda não tenha se cadastrado. Vale para a casa inteira: o parceiro(a) convidado também fica grátis.
        </p>
        <form onSubmit={add}>
          <label className="fld"><span>E-mail</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="pessoa@email.com" /></label>
          <label className="fld"><span>Observação (opcional)</span><input maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex: minha mãe, parceiro de lançamento…" /></label>
          <button className="go" disabled={busy}>{busy ? 'Adicionando…' : 'Dar acesso grátis'}</button>
        </form>
      </section>
      <section className="card">
        <div className="hd"><h2>Na lista</h2><span className="mut">{list.length}</span></div>
        {list.length ? list.map((f) => (
          <div className="li" key={f.email}>
            <span className="t"><div>{f.email}</div><div>{f.note ? `${f.note} · ` : ''}desde {new Date(f.created_at).toLocaleDateString('pt-BR')}</div></span>
            {f.email !== me.email.toLowerCase() && <div style={{ width: 120 }}><ConfirmButton label="Remover" confirmLabel="Confirmar" className="tag del" onConfirm={() => remove(f.email)} /></div>}
          </div>
        )) : <p className="empty">Ninguém ainda.</p>}
      </section>
    </>
  );
}
