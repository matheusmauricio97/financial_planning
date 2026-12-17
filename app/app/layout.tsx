import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { FinanceProvider } from '@/components/finance/FinanceProvider';
import { Shell } from '@/components/finance/Shell';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'App', robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { data } = await (await supabaseServer()).auth.getUser();
  if (!data.user) redirect('/entrar');
  return (
    <FinanceProvider>
      <Shell>{children}</Shell>
    </FinanceProvider>
  );
}
