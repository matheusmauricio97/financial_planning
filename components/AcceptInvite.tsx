'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

export function AcceptInvite({ token, email }: { token: string; email: string }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function accept() {
    setBusy(true);
    setErr('');
    const { error } = await supabaseBrowser().rpc('accept_invite', { p_token: token });
    setBusy(false);
    if (error) return setErr(error.message.includes('uuid') ? 'Link de convite inválido.' : error.message);
    router.replace('/app');
    router.refresh();
  }
  return (
    <>
      {err && <div className="err" role="alert">{err}</div>}
      <p className="mut" style={{ fontSize: 14 }}>Entrando como <b>{email}</b>.</p>
      <button className="go" onClick={accept} disabled={busy}>{busy ? 'Aceitando…' : 'Aceitar convite'}</button>
      <form action="/auth/sair" method="post"><button className="ghost">Entrar com outra conta</button></form>
    </>
  );
}
