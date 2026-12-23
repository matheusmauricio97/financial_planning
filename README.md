# Organizando suas finanças

Organizador financeiro pessoal e para casais, com cadastro, banco de dados na nuvem e assinatura mensal.

- **Site e app:** Next.js 15 (React). Funciona no navegador do celular e do computador e pode ser instalado na tela inicial.
- **Login e banco de dados:** Supabase (Postgres). Cada casa só enxerga os próprios dados, e isso é garantido pelo próprio banco.
- **Hospedagem:** Vercel, ligada a este repositório do GitHub.
- **Pagamento:** a estrutura já está pronta, mas a cobrança ainda está desligada (veja a seção 6).

---

## 1. Criar o banco de dados (Supabase)

1. Crie uma conta em **supabase.com** e clique em **New project**.
   - Nome: `organizando-financas`. Região: **South America (São Paulo)**.
   - Guarde a senha do banco num lugar seguro.
2. No menu da esquerda, abra **SQL Editor › New query**.
3. Abra o arquivo [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), copie **tudo**, cole no editor e clique em **Run**. Deve aparecer "Success".
   Depois faça o mesmo com [`supabase/migrations/0002_ensure_household.sql`](supabase/migrations/0002_ensure_household.sql). Rode os arquivos sempre em ordem, cada um numa query nova.
   Por último, crie **sua conta no site** e rode [`0003_free_access.sql`](supabase/migrations/0003_free_access.sql). **Antes de rodar, troque `SEU-EMAIL@exemplo.com` pelo seu e-mail.** Isso faz de você administrador, com acesso grátis para sempre. Para liberar outras pessoas, use **Mais › Administração do site** no app.
   Depois rode [`0004_admin_dashboard.sql`](supabase/migrations/0004_admin_dashboard.sql), que liga o painel de administração (clientes, pagamentos e números do site).
   Por fim, rode [`0005_home_layout.sql`](supabase/migrations/0005_home_layout.sql): ele salva na conta como cada pessoa personalizou a tela Hoje.
   E rode [`0006_tasks.sql`](supabase/migrations/0006_tasks.sql), que cria Tarefas (agenda, rotina e listas).
   E [`0007_month_start_day.sql`](supabase/migrations/0007_month_start_day.sql): preferência de abrir o app no mês seguinte a partir de um dia escolhido.
   E [`0008_page_layouts.sql`](supabase/migrations/0008_page_layouts.sql): guarda a arrumação de cada página (ordem, o que aparece e largura dos blocos).
4. Abra **Authentication › URL Configuration**:
   - **Site URL:** o endereço do seu site (ex.: `https://organizando-financas.vercel.app`). Volte aqui e ajuste quando tiver o domínio definitivo.
   - **Redirect URLs:** adicione `https://SEU-SITE/auth/callback` e `http://localhost:3000/auth/callback`.
5. Abra **Authentication › Sign In / Providers › Email** e deixe **Confirm email** ligado. Isso é recomendado.
6. Pegue as chaves em **Project Settings › API Keys** (ou no botão **Connect**):
   - **Project URL** vai em `NEXT_PUBLIC_SUPABASE_URL`.
   - **Publishable key** (`sb_publishable_…`), ou a **anon public** em projetos antigos, vai em `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - **Secret key** (ou **service_role**) vai em `SUPABASE_SECRET_KEY`. Ela só é usada no webhook de pagamento. **Nunca** coloque essa chave no código nem numa variável que comece com `NEXT_PUBLIC_`.

> **E-mails:** o envio padrão do Supabase serve para testes, mas tem limite baixo de envios por hora. Antes de abrir para o público, configure um SMTP próprio em **Authentication › Emails › SMTP Settings** (por exemplo, Resend, Brevo ou Amazon SES). Na mesma tela você pode traduzir os textos dos e-mails para português.

## 2. Colocar no ar (Vercel)

1. Crie uma conta em **vercel.com** usando **Continue with GitHub**.
2. Clique em **Add New… › Project**, escolha este repositório e clique em **Import**.
3. Em **Environment Variables**, cole as variáveis do arquivo [`.env.example`](.env.example) com os seus valores:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable / anon key |
   | `NEXT_PUBLIC_SITE_URL` | endereço do site, sem barra no fim |
   | `NEXT_PUBLIC_PLAN_PRICE` | ex.: `19,90` |
   | `NEXT_PUBLIC_TRIAL_DAYS` | ex.: `14` (só o texto exibido; o prazo real está no banco) |
   | `BILLING_ENFORCED` | `false` por enquanto |

4. Clique em **Deploy**. Em 1 a 2 minutos o site estará no ar.
5. Volte ao Supabase (passo 1.4) e confira se a Site URL e a Redirect URL usam o endereço que a Vercel criou.

Depois disso, **cada atualização enviada ao GitHub vai ao ar sozinha.**

**Domínio próprio:** na Vercel, abra **Settings › Domains** e adicione `seudominio.com.br`. Depois atualize a `NEXT_PUBLIC_SITE_URL` e as URLs do Supabase.

## 3. Testar

1. Abra o site, clique em **Criar conta**, confirme o e-mail e entre.
2. Lance uma receita, um gasto parcelado, uma conta fixa e uma meta.
3. Em **Mais › Finanças a dois**, convide um segundo e-mail seu. Copie o link, abra numa janela anônima, crie a conta com esse e-mail e aceite o convite. As duas contas devem ver os mesmos dados.
4. Crie uma terceira conta sem convite e confira que ela **não** vê nada das outras.

## 4. Rodar no computador (opcional)

```bash
npm install
cp .env.example .env.local   # e preencha os valores
npm run dev                  # abre em http://localhost:3000
```

## 5. Estrutura

```
app/
  page.tsx                página de vendas
  (auth)/                 entrar, cadastro, recuperar e nova senha
  auth/callback           destino dos links enviados por e-mail
  convite/[token]         aceitar convite do parceiro(a)
  app/                    o app (protegido por login)
    page.tsx              Início
    lancamentos/          Lançar (receita, gasto, parcelado, todo mês, metas)
    contas/               Contas fixas do mês
    metas/                Metas
    mais/                 Pessoas, convite, categorias, exportar/excluir conta
    assinatura/           Situação do teste grátis e da assinatura
  api/billing/            checkout e webhook do pagamento (prontos para ligar)
  termos, privacidade     modelos de Termos e Política (revisar com advogado)
components/finance/       telas, formulários e acesso aos dados
lib/                      formatação, tipos, Supabase e cobrança
supabase/migrations/      estrutura do banco + regras de segurança
prototipo/                versão antiga (arquivo único, dados só no navegador) — só para referência
middleware.ts             protege /app e, quando ligado, bloqueia quem não assinou
```

**Como funcionam os dados**
- Cada pessoa que se cadastra ganha uma **casa** com categorias padrão e **14 dias de teste**. Isso é criado automaticamente pelo banco.
- Lançamentos, contas, metas e categorias pertencem à casa. Quem aceita um convite entra na casa de quem convidou.
- Parcelas e repetições são lançamentos separados, ligados por `group_id`.
- O quanto já foi guardado numa meta é calculado pelo banco (`goal_progress`): valor inicial + lançamentos até hoje + contas pagas ligadas à meta.
- Excluir uma conta fixa só a arquiva. Os meses que já foram pagos continuam no histórico.

## 6. Ligar o pagamento (próxima etapa)

A estrutura já está pronta. Falta só a parte específica do provedor escolhido:

1. Escolha o provedor: **Stripe**, **Mercado Pago** ou **Asaas**. Para o público brasileiro, prefira um que aceite **Pix recorrente**.
2. Implemente `createCheckout` e `parseWebhook` em [`lib/billing.ts`](lib/billing.ts). Envie o `householdId` como referência/metadata, para o webhook saber qual casa atualizar.
3. Na Vercel, preencha `BILLING_PROVIDER`, `BILLING_SECRET_KEY`, `BILLING_WEBHOOK_SECRET` e `SUPABASE_SECRET_KEY`.
4. No painel do provedor, cadastre o webhook `https://SEU-SITE/api/billing/webhook`.
5. Teste no modo de testes do provedor. Quando estiver tudo certo, mude `BILLING_ENFORCED=true`.
   - Com isso, quem estiver sem teste válido e sem assinatura ativa só consegue abrir **Assinatura** e **Mais** (onde dá para exportar e excluir os dados).
   - Para reforçar, dá para incluir `public.has_access(household_id)` nas regras de inserção do banco.

O botão **Assinar** já chama `/api/billing/checkout`. Hoje ele responde "Pagamento ainda não disponível. Em breve!".

## 7. Antes de abrir ao público

- [ ] Revisar **Termos de uso** e **Política de privacidade** com um advogado e preencher os campos entre `[colchetes]`.
- [ ] Falar com um contador sobre CNPJ e nota fiscal da mensalidade.
- [ ] Configurar SMTP próprio e traduzir os e-mails do Supabase.
- [ ] Ligar e testar o pagamento (seção 6).
- [ ] Domínio próprio.
- [ ] Ativar backups no Supabase (em planos pagos há backup diário e restauração de ponto no tempo).
- [ ] (Opcional) Ferramenta de monitoramento de erros, como Sentry.
