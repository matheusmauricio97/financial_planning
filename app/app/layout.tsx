import type { Metadata } from 'next';
import { FinanceProvider } from '@/components/finance/FinanceProvider';
import { Shell } from '@/components/finance/Shell';

export const metadata: Metadata = { title: 'App', robots: { index: false } };

// O acesso a /app é verificado no middleware; aqui não há nada a buscar no servidor,
// então as telas podem ser pré-carregadas e trocam na hora.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <FinanceProvider>
      <Shell>{children}</Shell>
    </FinanceProvider>
  );
}
