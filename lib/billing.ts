/**
 * Cobrança — estrutura pronta para ligar um provedor de pagamento.
 *
 * Como ligar (resumo; detalhes no README):
 *  1. Escolha o provedor e preencha BILLING_PROVIDER, BILLING_SECRET_KEY, BILLING_WEBHOOK_SECRET e SUPABASE_SECRET_KEY.
 *  2. Implemente `createCheckout` e `parseWebhook` do provedor escolhido abaixo.
 *  3. Cadastre a URL  https://SEU-DOMINIO/api/billing/webhook  no painel do provedor.
 *  4. Quando tudo estiver testado, troque BILLING_ENFORCED para true.
 */
import type { SubStatus } from './types';

export type CheckoutInput = { householdId: string; email: string; successUrl: string; cancelUrl: string };

/** Evento já traduzido para o nosso formato, vindo do webhook do provedor. */
export type BillingEvent = {
  householdId: string;
  status: SubStatus;
  currentPeriodEnd?: string;
  customerId?: string;
  subscriptionId?: string;
  /** Se o evento for de cobrança, registra no histórico (aparece no painel de administração). */
  payment?: { id: string; amount: number; status: 'paid' | 'pending' | 'failed' | 'refunded'; paidAt?: string };
};

export interface BillingProvider {
  name: 'stripe' | 'mercadopago' | 'asaas';
  /** Cria a página de pagamento e devolve o link para onde mandar o usuário. */
  createCheckout(input: CheckoutInput): Promise<{ url: string }>;
  /** Link do portal para o cliente trocar cartão/cancelar (se o provedor oferecer). */
  createPortal?(customerId: string, returnUrl: string): Promise<{ url: string }>;
  /** Valida a assinatura do webhook e traduz o evento. Devolve null para eventos ignorados. */
  parseWebhook(req: Request): Promise<BillingEvent | null>;
}

const notReady = (name: BillingProvider['name']): BillingProvider => ({
  name,
  async createCheckout() {
    throw new BillingNotConfigured(`Integração com ${name} ainda não implementada (veja lib/billing.ts).`);
  },
  async parseWebhook() {
    throw new BillingNotConfigured(`Webhook de ${name} ainda não implementado (veja lib/billing.ts).`);
  },
});

export class BillingNotConfigured extends Error {}

export function getBillingProvider(): BillingProvider | null {
  switch (process.env.BILLING_PROVIDER) {
    case 'stripe': return notReady('stripe');           // TODO: implementar com o SDK "stripe"
    case 'mercadopago': return notReady('mercadopago'); // TODO: assinaturas (preapproval) do Mercado Pago
    case 'asaas': return notReady('asaas');             // TODO: /v3/subscriptions do Asaas
    default: return null;
  }
}

export const billingEnforced = () => process.env.BILLING_ENFORCED === 'true';
