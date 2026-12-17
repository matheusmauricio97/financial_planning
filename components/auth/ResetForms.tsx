'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { authError } from '@/lib/utils';

export function ForgotForm() {
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const email = String(new FormData(e.currentTarget).get('email')).trim();
    const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/nova-senha`,
    });
    setBusy(false);
    if (error) return setErr(authError(error.message));
    setSent(true);
  }

  return (
    <form className="card" onSubmit={submit} style={{ marginTop: 18 }}>
      <h1 style={{ marginTop: 0 }}>Recuperar senha</h1>
      {sent ? (
        <div className="okmsg">Se esse e-mail tiver cadastro, você vai receber um link para criar uma nova senha.</div>
      ) : (
        <>
          <p className="mut" style={{ marginTop: 0 }}>Digite seu e-mail e enviaremos um link.</p>
          {err && <div className="err" role="alert">{err}</div>}
          <label className="fld"><span>E-mail</span><input name="email" type="email" autoComplete="email" required /></label>
          <button className="go" disabled={busy}>{busy ? 'Enviando…' : 'Enviar link'}</button>
        </>
      )}
      <div className="authlinks"><Link href="/entrar">Voltar para entrar</Link></div>
    </form>
  );
}

export function NewPasswordForm() {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr('');
    const f = new FormData(e.currentTarget);
    const p = String(f.get('password'));
    if (p !== String(f.get('confirm'))) return setErr('As senhas não são iguais.');
    if (p.length < 8 || !/[a-zA-Z]/.test(p) || !/\d/.test(p)) return setErr('Use pelo menos 8 caracteres, com letras e números.');
    setBusy(true);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.updateUser({ password: p });
    setBusy(false);
    if (error) return setErr(authError(error.message));
    router.replace('/app');
    router.refresh();
  }

  return (
    <form className="card" onSubmit={submit} style={{ marginTop: 18 }}>
      <h1 style={{ marginTop: 0 }}>Nova senha</h1>
      {err && <div className="err" role="alert">{err}</div>}
      <label className="fld"><span>Nova senha</span><input name="password" type="password" autoComplete="new-password" required minLength={8} /></label>
      <label className="fld"><span>Repita a nova senha</span><input name="confirm" type="password" autoComplete="new-password" required minLength={8} /></label>
      <button className="go" disabled={busy}>{busy ? 'Salvando…' : 'Salvar nova senha'}</button>
    </form>
  );
}
