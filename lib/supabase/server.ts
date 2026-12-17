import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { SUPABASE_KEY, SUPABASE_URL } from './env';

/** Cliente do Supabase para páginas e rotas do servidor (usa a sessão do usuário). */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o middleware renova a sessão.
        }
      },
    },
  });
}

/**
 * Cliente com a chave secreta: ignora as regras de segurança.
 * Use APENAS no servidor, em rotas como o webhook de pagamento.
 */
export function supabaseAdmin() {
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('SUPABASE_SECRET_KEY não configurada');
  return createClient(SUPABASE_URL, secret, { auth: { persistSession: false } });
}
