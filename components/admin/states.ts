export const STATES: Record<string, { label: string; color: string }> = {
  active: { label: 'Pagante', color: '#4f8a3e' },
  trialing: { label: 'Em teste', color: '#4f8bdc' },
  free: { label: 'Grátis', color: '#9bc53d' },
  past_due: { label: 'Pagamento pendente', color: '#dd7330' },
  trial_expired: { label: 'Teste acabou', color: '#d9534f' },
  canceled: { label: 'Cancelado', color: '#8a8a86' },
  expired: { label: 'Expirado', color: '#b0aca6' },
};
export const stateOf = (s?: string | null) => STATES[s ?? ''] ?? { label: s ?? '—', color: '#b0aca6' };
export const planPrice = () => Number((process.env.NEXT_PUBLIC_PLAN_PRICE ?? '19,90').replace(/\./g, '').replace(',', '.')) || 0;
