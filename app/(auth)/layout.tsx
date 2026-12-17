import Link from 'next/link';
import { Logo } from '@/components/Logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="authbox">
        <Link href="/" className="row" style={{ textDecoration: 'none' }} aria-label="Página inicial">
          <Logo />
          <b style={{ lineHeight: 1.15 }}>Organizando<br />suas finanças</b>
        </Link>
        {children}
      </div>
    </main>
  );
}
