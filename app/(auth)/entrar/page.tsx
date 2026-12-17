import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Entrar' };

const NOTICES: Record<string, string> = {
  confirmado: 'E-mail confirmado! Agora é só entrar.',
  senha: 'Senha alterada. Entre com a nova senha.',
  erro: 'Esse link expirou ou já foi usado. Tente de novo.',
};

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; aviso?: string }> }) {
  const { next, aviso } = await searchParams;
  return <LoginForm next={next} notice={aviso ? NOTICES[aviso] : undefined} />;
}
