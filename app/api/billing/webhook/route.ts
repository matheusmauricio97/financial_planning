import { NextResponse } from 'next/server';
import { getBillingProvider } from '@/lib/billing';
import { supabaseAdmin } from '@/lib/supabase/server';

/** Recebe avisos do provedor de pagamento e atualiza a assinatura no banco. */
export async function POST(req: Request) {
  const provider = getBillingProvider();
  if (!provider) return NextResponse.json({ error: 'billing desligado' }, { status: 501 });
  try {
    const ev = await provider.parseWebhook(req);
    if (!ev) return NextResponse.json({ ignored: true });
    const { error } = await supabaseAdmin()
      .from('subscriptions')
      .update({
        status: ev.status,
        current_period_end: ev.currentPeriodEnd ?? null,
        provider: provider.name,
        provider_customer_id: ev.customerId ?? null,
        provider_subscription_id: ev.subscriptionId ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('household_id', ev.householdId);
    if (error) throw error;
    if (ev.payment) {
      const { error: pe } = await supabaseAdmin().from('payments').upsert(
        {
          household_id: ev.householdId,
          provider: provider.name,
          provider_payment_id: ev.payment.id,
          amount: ev.payment.amount,
          status: ev.payment.status,
          paid_at: ev.payment.paidAt ?? null,
        },
        { onConflict: 'provider_payment_id' },
      );
      if (pe) throw pe;
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[billing/webhook]', e);
    return NextResponse.json({ error: 'falha ao processar' }, { status: 400 });
  }
}
