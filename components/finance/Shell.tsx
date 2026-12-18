'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { useFin } from './FinanceProvider';

const NAV = [
  { href: '/app', label: 'Início', title: 'Início', d: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { href: '/app/lancamentos', label: 'Lançar', title: 'Lançamentos', d: 'M12 5v14M5 12h14' },
  { href: '/app/contas', label: 'Contas', title: 'Contas', d: 'M3 9a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M16 15h2' },
  { href: '/app/relatorio', label: 'Relatório', title: 'Relatório', d: 'M4 20V10M10 20V4M16 20v-7M2 20h20' },
  { href: '/app/metas', label: 'Metas', title: 'Metas', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 4.2a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z' },
  { href: '/app/mais', label: 'Mais', title: 'Mais', d: 'M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { people, me, sub, ready, fatal, isFree, isAdmin } = useFin();
  const active = NAV.find((n) => (n.href === '/app' ? path === '/app' : path.startsWith(n.href)));
  const title = path.startsWith('/app/assinatura') ? 'Assinatura' : path.startsWith('/app/admin') ? 'Administração' : active?.title ?? 'Início';
  const meName = people.find((p) => p.user_id === me.id)?.name ?? me.email;
  const trialDays = !isFree && sub?.status === 'trialing' ? Math.ceil((new Date(sub.trial_ends_at).getTime() - Date.now()) / 864e5) : null;

  return (
    <>
      <header className="top">
        <Logo />
        <h1>{title}</h1>
        <Link className="av" href="/app/mais" aria-label="Sua conta">{(meName || '?').charAt(0).toUpperCase()}</Link>
      </header>
      <main className="appmain" aria-live="polite">
        {ready && trialDays !== null && !path.startsWith('/app/assinatura') && (
          <Link href="/app/assinatura" className="banner w">
            {trialDays > 0 ? <>Teste grátis: <b>{trialDays} {trialDays === 1 ? 'dia' : 'dias'}</b> restantes</> : <>Seu teste grátis terminou</>}
            <span className="sp" />Ver planos ›
          </Link>
        )}
        {fatal ? <div className="card w"><div className="err">{fatal}</div><form action="/auth/sair" method="post"><button className="ghost">Sair</button></form></div> : children}
      </main>
      <nav className="nav" aria-label="Navegação principal">
        <Link href="/app" className="brand"><Logo /><b>Organizando<br />suas finanças</b></Link>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={active?.href === n.href ? 'on' : ''} aria-current={active?.href === n.href ? 'page' : undefined}>
            <svg viewBox="0 0 24 24"><path d={n.d} /></svg>{n.label}
          </Link>
        ))}
        {isAdmin && (
          <Link href="/app/admin" className={`adminlink ${path.startsWith('/app/admin') ? 'on' : ''}`}>
            <svg viewBox="0 0 24 24"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" /></svg>Admin
          </Link>
        )}
      </nav>
    </>
  );
}
