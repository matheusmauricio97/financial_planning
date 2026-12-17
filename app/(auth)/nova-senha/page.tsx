import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { NewPasswordForm } from '@/components/auth/ResetForms';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Nova senha' };

export default async function Page() {
  const { data } = await (await supabaseServer()).auth.getUser();
  if (!data.user) redirect('/entrar?aviso=erro');
  return <NewPasswordForm />;
}
