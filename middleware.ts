import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from '@/lib/supabase/env';
import { safeNext } from '@/lib/utils';

const AUTH_PAGES = ['/entrar', '/cadastro', '/recuperar-senha'];
// Telas liberadas mesmo sem assinatura (para assinar, exportar dados ou excluir a conta)
const ALWAYS_OPEN = ['/app/assinatura', '/app/mais'];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Valida a assinatura do token de login (rápido; renova a sessão quando precisa).
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub as string } : null;
  const path = request.nextUrl.pathname;

  if (!user && path.startsWith('/app')) {
    const url = request.nextUrl.clone();
    url.pathname = '/entrar';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }
  // Cobrança: só bloqueia quando BILLING_ENFORCED=true (deixe false até ligar o pagamento)
  if (user && process.env.BILLING_ENFORCED === 'true' && path.startsWith('/app') && !ALWAYS_OPEN.some((p) => path.startsWith(p))) {
    const { data: prof } = await supabase.from('profiles').select('household_id').eq('id', user.id).single();
    const { data: ok } = await supabase.rpc('has_access', { h: prof?.household_id });
    if (!ok) {
      const url = request.nextUrl.clone();
      url.pathname = '/app/assinatura';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }
  if (user && AUTH_PAGES.includes(path)) {
    const url = request.nextUrl.clone();
    url.pathname = safeNext(request.nextUrl.searchParams.get('next'));
    url.search = '';
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|.*\\.(?:png|jpg|svg|webp)$).*)'],
};
