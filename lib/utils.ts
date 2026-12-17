/** Aceita só caminhos internos (evita redirecionar para outro site). */
export function safeNext(next: string | null | undefined, fallback = '/app') {
  return next && /^\/(?!\/)/.test(next) && !next.startsWith('/\\') ? next : fallback;
}

/** Traduz mensagens de erro comuns do Supabase Auth. */
export function authError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail: enviamos um link para a sua caixa de entrada.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Este e-mail já tem cadastro. Tente entrar.';
  if (m.includes('password should be') || m.includes('weak')) return 'Senha fraca: use pelo menos 8 caracteres, com letras e números.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if (m.includes('same password') || m.includes('different from the old')) return 'A nova senha precisa ser diferente da anterior.';
  return msg;
}
