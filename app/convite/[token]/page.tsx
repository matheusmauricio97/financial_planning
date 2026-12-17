import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { AcceptInvite } from '@/components/AcceptInvite';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Convite' };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { data } = await (await supabaseServer()).auth.getUser();
  const here = `/convite/${encodeURIComponent(token)}`;
  return (
    <main className="auth">
      <div className="authbox">
        <div className="row"><Logo /><b>Organizando<br />suas finanças</b></div>
        <div className="card" style={{ marginTop: 18 }}>
          <h1 style={{ marginTop: 0, fontSize: 28 }}>Você foi convidado(a)</h1>
          <p>Alguém quer dividir as finanças da casa com você. Aceitando, vocês dois passam a ver e lançar nas mesmas finanças.</p>
          {data.user ? (
            <AcceptInvite token={token} email={data.user.email ?? ''} />
          ) : (
            <>
              <p className="mut" style={{ fontSize: 14 }}>Use o mesmo e-mail que recebeu o convite.</p>
              <Link className="go" href={`/cadastro?next=${encodeURIComponent(here)}`}>Criar conta e aceitar</Link>
              <Link className="ghost" href={`/entrar?next=${encodeURIComponent(here)}`}>Já tenho conta</Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
