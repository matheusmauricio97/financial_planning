'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/Logo';
import { useFin } from './FinanceProvider';

type NavItem = { href: string; label: string; title: string; d: string; exact?: boolean };

const ICON = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  tasks: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 12l3 3 5-6',
  wallet: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M16 15h2',
  calendar: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 3v5M16 3v5',
  dots: 'M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  pie: 'M12 3v9h9A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 9H15z',
  plus: 'M12 5v14M5 12h14',
  card: 'M3 9a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M16 15h2',
  bars: 'M4 20V10M10 20V4M16 20v-7M2 20h20',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 4.2a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z',
  back: 'M15 5l-7 7 7 7',
  shield: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
};

/** Barra principal: os "apps" dentro do app */
const MAIN: NavItem[] = [
  { href: '/app', label: 'Hoje', title: 'Hoje', d: ICON.home, exact: true },
  { href: '/app/tarefas', label: 'Tarefas', title: 'Tarefas', d: ICON.tasks },
  { href: '/app/financas', label: 'Finanças', title: 'Finanças', d: ICON.wallet },
  { href: '/app/calendario', label: 'Calendário', title: 'Calendário', d: ICON.calendar },
  { href: '/app/mais', label: 'Mais', title: 'Mais', d: ICON.dots },
];

/** Abas de dentro de Finanças */
const FIN: NavItem[] = [
  { href: '/app/financas', label: 'Resumo', title: 'Finanças', d: ICON.pie, exact: true },
  { href: '/app/financas/lancamentos', label: 'Lançar', title: 'Lançamentos', d: ICON.plus },
  { href: '/app/financas/contas', label: 'Contas', title: 'Contas', d: ICON.card },
  { href: '/app/financas/relatorio', label: 'Relatório', title: 'Relatório', d: ICON.bars },
  { href: '/app/financas/metas', label: 'Metas', title: 'Metas', d: ICON.target },
];

/** Abas de dentro de Tarefas */
const TASKS: NavItem[] = [
  { href: '/app/tarefas', label: 'Agenda', title: 'Tarefas', d: ICON.tasks, exact: true },
  { href: '/app/tarefas/rotina', label: 'Rotina', title: 'Rotina', d: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M21 3v5h-5' },
  { href: '/app/tarefas/listas', label: 'Listas', title: 'Listas', d: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01' },
];

/** Alterna claro/escuro (guardado no aparelho). */
function ThemeButton() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    setDark(t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  }, []);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  };
  return (
    <button className="tbicon" onClick={flip} aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'} title={dark ? 'Tema claro' : 'Tema escuro'}>
      <Icon d={dark ? 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' : 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z'} />
    </button>
  );
}

const isOn = (n: NavItem, path: string) => (n.exact ? path === n.href : path === n.href || path.startsWith(n.href + '/'));
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

export function Shell({ children }: { children: React.ReactNode }) {
  const realPath = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [realPath]);
  const path = pending ?? realPath;
  const go = (href: string) => () => { if (href !== realPath) setPending(href); };
  const { people, me, sub, ready, fatal, isFree, isAdmin } = useFin();
  const inFin = path.startsWith('/app/financas');
  const inTasks = path.startsWith('/app/tarefas');
  const SUB = inFin ? FIN : inTasks ? TASKS : null; // módulo com abas próprias
  const subRoot = inFin ? '/app/financas' : '/app/tarefas';
  const finTab = SUB?.find((n) => isOn(n, path));
  const mainTab = MAIN.find((n) => isOn(n, path) || (n.href === '/app/financas' && inFin) || (n.href === '/app/tarefas' && inTasks));
  const title = path.startsWith('/app/assinatura') ? 'Assinatura' : path.startsWith('/app/admin') ? 'Administração' : SUB ? finTab?.title ?? (inFin ? 'Finanças' : 'Tarefas') : mainTab?.title ?? 'Hoje';
  const meName = people.find((p) => p.user_id === me.id)?.name ?? me.email;
  const trialDays = !isFree && sub?.status === 'trialing' ? Math.ceil((new Date(sub.trial_ends_at).getTime() - Date.now()) / 864e5) : null;

  return (
    <>
      <header className="top">
        {SUB ? (
          <Link href="/app" onClick={go('/app')} className="topback" aria-label="Voltar para o início"><Icon d={ICON.back} /></Link>
        ) : (
          <Logo />
        )}
        <div className="toptitle">
          {SUB && finTab?.href !== subRoot && <span className="crumb">{inFin ? 'Finanças' : 'Tarefas'}</span>}
          <h1>{title}</h1>
        </div>
        <Link className="av" href="/app/mais" aria-label="Sua conta">{(meName || '?').charAt(0).toUpperCase()}</Link>
      </header>

      <main className="appmain" aria-live="polite">
        {ready && trialDays !== null && !path.startsWith('/app/assinatura') && (
          <Link href="/app/assinatura" className="banner w">
            {trialDays > 0 ? <>Teste grátis: <b>{trialDays} {trialDays === 1 ? 'dia' : 'dias'}</b> restantes</> : <>Seu teste grátis terminou</>}
            <span className="sp" />Ver planos ›
          </Link>
        )}
        {SUB && (
          <div className="subtabs w" aria-label={`Abas de ${inFin ? 'Finanças' : 'Tarefas'}`}>
            {SUB.map((n) => <Link key={n.href} href={n.href} onClick={go(n.href)} className={isOn(n, path) ? 'on' : ''}><Icon d={n.d} />{n.label}</Link>)}
          </div>
        )}
        {fatal ? <div className="card w"><div className="err">{fatal}</div><form action="/auth/sair" method="post"><button className="ghost">Sair</button></form></div> : children}
      </main>

      {/* Celular: barra de baixo que troca de conteúdo dentro de Finanças */}
      <nav className="nav navmob" aria-label={SUB ? `Navegação de ${inFin ? 'Finanças' : 'Tarefas'}` : 'Navegação principal'}>
        {SUB ? (
          <div className="navset fin" key={subRoot}>
            <Link href="/app" onClick={go('/app')} className="navback" aria-label="Voltar para o menu principal"><Icon d={ICON.back} />Voltar</Link>
            {SUB.map((n) => (
              <Link key={n.href} href={n.href} onClick={go(n.href)} className={isOn(n, path) ? 'on' : ''} aria-current={isOn(n, path) ? 'page' : undefined}><Icon d={n.d} />{n.label}</Link>
            ))}
          </div>
        ) : (
          <div className="navset" key="main">
            {MAIN.map((n) => (
              <Link key={n.href} href={n.href} onClick={go(n.href)} className={mainTab?.href === n.href ? 'on' : ''} aria-current={mainTab?.href === n.href ? 'page' : undefined}><Icon d={n.d} />{n.label}</Link>
            ))}
          </div>
        )}
      </nav>

      {/* Computador: barra no topo */}
      <nav className="nav navdesk" aria-label="Navegação">
        <Link href="/app" className="tblogo" aria-label="Início"><Logo size={48} /></Link>
        <div className="tbpill">
          {MAIN.map((n) => (
            <Link key={n.href} href={n.href} onClick={go(n.href)} className={mainTab?.href === n.href ? 'on' : ''} aria-current={mainTab?.href === n.href ? 'page' : undefined}>{n.label}</Link>
          ))}
        </div>
        <div className="tbright">
          {isAdmin && <Link href="/app/admin" className="tbicon" aria-label="Administração" title="Administração"><Icon d={ICON.shield} /></Link>}
          <ThemeButton />
          <Link className="av" href="/app/mais" aria-label="Sua conta">{(meName || '?').charAt(0).toUpperCase()}</Link>
        </div>
      </nav>
    </>
  );
}
