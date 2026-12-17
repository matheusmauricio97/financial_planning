'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { authError, safeNext } from '@/lib/utils';

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const { error } = await supabaseBrowser().auth.signInWithPassword({
      email: String(f.get('email')).trim(),
      password: String(f.get('password')),
    });
    setBusy(false);
    if (error) return setErr(authError(error.message));
    router.replace(safeNext(next));
    router.refresh();
  }

  const q = next ? `?next=${encodeURIComponent(next)}` : '';
  return (
    <form className="card" onSubmit={submit} style={{ marginTop: 18 }}>
      <h1 style={{ marginTop: 0 }}>Entrar</h1>
      <p className="mut" style={{ marginTop: 0 }}>Que bom te ver de novo.</p>
      {notice && <div className="okmsg">{notice}</div>}
      {err && <div className="err" role="alert">{err}</div>}
      <label className="fld"><span>E-mail</span><input name="email" type="email" autoComplete="email" required /></label>
      <label className="fld"><span>Senha</span><input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="go" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      <div className="authlinks">
        <Link href="/recuperar-senha">Esqueci a senha</Link>
        <Link href={`/cadastro${q}`}><b>Criar conta</b></Link>
      </div>
    </form>
  );
}
