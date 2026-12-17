import Link from 'next/link';
import { Logo } from './Logo';

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="legal">
      <Link href="/" className="row" style={{ textDecoration: 'none' }}><Logo size={40} /><b>Organizando suas finanças</b></Link>
      <h1>{title}</h1>
      <p className="err" style={{ display: 'inline-block' }}>Modelo inicial — revise com um advogado antes de lançar e preencha os campos entre colchetes.</p>
      {children}
    </main>
  );
}
