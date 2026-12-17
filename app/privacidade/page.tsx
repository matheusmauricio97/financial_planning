import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Política de privacidade' };

export default function Page() {
  return (
    <LegalPage title="Política de privacidade">
      <p>Última atualização: [data]. Esta política explica como [razão social], CNPJ [número] (controladora), trata seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018 — LGPD).</p>
      <h2>1. Dados que coletamos</h2>
      <ul>
        <li>Cadastro: nome e e-mail.</li>
        <li>Dados que você registra: receitas, gastos, contas, categorias, metas e nomes de pessoas da casa.</li>
        <li>Dados técnicos: data de acesso e informações do navegador, para segurança.</li>
        <li>Pagamento: processado pelo [provedor de pagamento]; não armazenamos dados completos de cartão.</li>
      </ul>
      <h2>2. Para que usamos</h2>
      <p>Para prestar o serviço (execução de contrato), cobrar a assinatura, manter a segurança da conta e cumprir obrigações legais. Não vendemos seus dados e não os usamos para publicidade de terceiros.</p>
      <h2>3. Compartilhamento</h2>
      <p>Com fornecedores necessários ao funcionamento: hospedagem e banco de dados ([Supabase, Vercel]), envio de e-mails e pagamento ([provedor]). Os dados de uma casa ficam visíveis apenas para as pessoas que você convidar.</p>
      <h2>4. Armazenamento e segurança</h2>
      <p>Os dados ficam em servidores em nuvem [região], com conexão criptografada e controle de acesso por conta. Mantemos os dados enquanto a conta estiver ativa.</p>
      <h2>5. Seus direitos</h2>
      <p>Você pode acessar, corrigir, exportar (Mais › Exportar meus dados) e excluir seus dados (Mais › Excluir conta) a qualquer momento, além de solicitar informações pelo e-mail [e-mail do encarregado/DPO].</p>
      <h2>6. Contato</h2>
      <p>Encarregado de dados: [nome] — [e-mail].</p>
    </LegalPage>
  );
}
