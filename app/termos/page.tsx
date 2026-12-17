import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Termos de uso' };

export default function Page() {
  return (
    <LegalPage title="Termos de uso">
      <p>Última atualização: [data]. Estes termos regem o uso do serviço “Organizando suas finanças”, oferecido por [razão social], CNPJ [número], com sede em [endereço] (“nós”).</p>
      <h2>1. O serviço</h2>
      <p>Ferramenta online para registro e organização de finanças pessoais e familiares. O serviço não é instituição financeira, não movimenta dinheiro e não oferece recomendação de investimentos.</p>
      <h2>2. Conta</h2>
      <p>Você é responsável pelas informações cadastradas, por manter sua senha em sigilo e por todas as atividades feitas na sua conta. É preciso ter 18 anos ou mais.</p>
      <h2>3. Assinatura e teste grátis</h2>
      <p>O serviço é oferecido por assinatura mensal de R$ [valor], com período de teste gratuito de [N] dias. A cobrança é recorrente até o cancelamento, que pode ser feito a qualquer momento e vale a partir do próximo ciclo. [Política de reembolso e direito de arrependimento de 7 dias, conforme o Código de Defesa do Consumidor.]</p>
      <h2>4. Uso adequado</h2>
      <p>É proibido usar o serviço para fins ilegais, tentar acessar dados de outras contas ou interferir no funcionamento do sistema.</p>
      <h2>5. Disponibilidade e responsabilidade</h2>
      <p>Trabalhamos para manter o serviço disponível e seus dados protegidos, mas não garantimos funcionamento ininterrupto. As decisões financeiras tomadas a partir das informações registradas são de responsabilidade do usuário.</p>
      <h2>6. Encerramento</h2>
      <p>Você pode excluir sua conta a qualquer momento em Mais › Sua conta. Podemos suspender contas que violem estes termos.</p>
      <h2>7. Contato e foro</h2>
      <p>Dúvidas: [e-mail de contato]. Fica eleito o foro da comarca de [cidade/UF].</p>
    </LegalPage>
  );
}
