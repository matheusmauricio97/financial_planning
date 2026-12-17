'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { authError, safeNext } from '@/lib/utils';

export function SignupForm({ next }: { next?: string }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr('');
    const f = new FormData(e.currentTarget);
    const password = String(f.get('password'));
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password))
      return setErr('Use uma senha com pelo menos 8 caracteres, com letras e números.');
    if (!f.get('terms')) return setErr('Para continuar, aceite os Termos de uso e a Política de privacidade.');
    setBusy(true);
    const email = String(f.get('email')).trim();
    const dest = safeNext(next);
    const { data, error } = await supabaseBrowser().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: String(f.get('name')).trim().slice(0, 30) },
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(dest)}`,
      },
    });
    setBusy(false);
    if (error) return setErr(authError(error.message));
    // Sem confirmação de e-mail ligada, já vem com sessão.
    if (data.session) {
      router.replace(dest);
      router.refresh();
    } else setSentTo(email);
  }

  if (sentTo)
    return (
      <div className="card" style={{ marginTop: 18 }}>
        <h1 style={{ marginTop: 0 }}>Confira seu e-mail</h1>
        <p>Enviamos um link de confirmação para <b>{sentTo}</b>. Toque nele para ativar sua conta.</p>
        <p className="mut" style={{ fontSize: 14 }}>Não chegou? Veja a caixa de spam ou promoções.</p>
        <Link className="ghost" href="/entrar">Voltar para entrar</Link>
      </div>
    );

  const trial = process.env.NEXT_PUBLIC_TRIAL_DAYS ?? '14';
  return (
    <form className="card" onSubmit={submit} style={{ marginTop: 18 }}>
      <h1 style={{ marginTop: 0 }}>Criar conta</h1>
      <p className="mut" style={{ marginTop: 0 }}>{trial} dias grátis, sem cartão.</p>
      {err && <div className="err" role="alert">{err}</div>}
      <label className="fld"><span>Seu nome</span><input name="name" autoComplete="given-name" required maxLength={30} /></label>
      <label className="fld"><span>E-mail</span><input name="email" type="email" autoComplete="email" required /></label>
      <label className="fld"><span>Senha (mín. 8, com letras e números)</span><input name="password" type="password" autoComplete="new-password" required minLength={8} /></label>
      <label className="check"><input type="checkbox" name="terms" /> <span>Li e aceito os <Link href="/termos" target="_blank">Termos de uso</Link> e a <Link href="/privacidade" target="_blank">Política de privacidade</Link>.</span></label>
      <button className="go" disabled={busy}>{busy ? 'Criando…' : 'Criar minha conta'}</button>
      <div className="authlinks"><span className="mut">Já tem conta?</span><Link href={`/entrar${next ? `?next=${encodeURIComponent(next)}` : ''}`}><b>Entrar</b></Link></div>
    </form>
  );
}
