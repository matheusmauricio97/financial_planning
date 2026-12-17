import { NextResponse } from 'next/server';
import { BillingNotConfigured, getBillingProvider } from '@/lib/billing';
import { SITE_URL } from '@/lib/supabase/env';
import { supabaseServer } from '@/lib/supabase/server';

/** Inicia o pagamento da assinatura da casa do usuário logado. */
export async function POST() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return NextResponse.json({ error: 'Faça login.' }, { status: 401 });
  const { data: prof } = await sb.from('profiles').select('household_id').eq('id', data.user.id).single();
  if (!prof?.household_id) return NextResponse.json({ error: 'Casa não encontrada.' }, { status: 400 });

  const { data: free } = await sb.rpc('household_is_free', { h: prof.household_id });
  if (free === true) return NextResponse.json({ error: 'Sua conta já é grátis para sempre.' }, { status: 400 });

  const provider = getBillingProvider();
  if (!provider) return NextResponse.json({ error: 'Pagamento ainda não disponível. Em breve!' }, { status: 501 });
  try {
    const { url } = await provider.createCheckout({
      householdId: prof.household_id,
      email: data.user.email ?? '',
      successUrl: `${SITE_URL}/app/assinatura?status=ok`,
      cancelUrl: `${SITE_URL}/app/assinatura`,
    });
    return NextResponse.json({ url });
  } catch (e) {
    const msg = e instanceof BillingNotConfigured ? 'Pagamento ainda não disponível. Em breve!' : 'Não foi possível iniciar o pagamento.';
    console.error('[billing/checkout]', e);
    return NextResponse.json({ error: msg }, { status: e instanceof BillingNotConfigured ? 501 : 500 });
  }
}
