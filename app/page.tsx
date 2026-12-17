import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { supabaseConfigured } from '@/lib/supabase/env';
import { supabaseServer } from '@/lib/supabase/server';
import './landing.css';

const FEATS = [
  ['R$', 'Sobra do mês na hora', 'Receitas, gastos e contas num só lugar. Você vê quanto sobra antes do mês acabar.'],
  ['✓', 'Contas fixas com check', 'Aluguel, luz, internet: cadastre uma vez, marque como paga todo mês e veja o que está atrasado.'],
  ['%', 'Parcelado e todo mês', 'Compras parceladas e receitas recorrentes já aparecem nos meses seguintes.'],
  ['◎', 'Metas que andam sozinhas', 'Cada meta vira uma categoria. Guardou dinheiro? A meta sobe automaticamente.'],
  ['≡', 'Categorias do seu jeito', 'Crie categorias e subcategorias e veja para onde o dinheiro foi — e de onde veio.'],
  ['⇄', 'Celular e computador', 'Tudo sincronizado. Instale na tela inicial do celular como um app.'],
];

export default async function Home() {
  let logged = false;
  if (supabaseConfigured) {
    const { data } = await (await supabaseServer()).auth.getUser();
    logged = Boolean(data.user);
  }
  const price = process.env.NEXT_PUBLIC_PLAN_PRICE ?? '19,90';
  const trial = process.env.NEXT_PUBLIC_TRIAL_DAYS ?? '14';
  const cta = logged ? { href: '/app', label: 'Abrir o app' } : { href: '/cadastro', label: `Começar ${trial} dias grátis` };

  return (
    <div className="lp">
      <header className="lp-top">
        <Link href="/" className="brand"><Logo size={40} /><span>Organizando<br />suas finanças</span></Link>
        {!logged && <Link href="/entrar" style={{ fontWeight: 600, textDecoration: 'none', padding: '0 8px' }}>Entrar</Link>}
        <Link href={cta.href} className="btn">{logged ? 'Abrir o app' : 'Criar conta'}</Link>
      </header>

      <section className="hero">
        <div>
          <h1>Seu dinheiro organizado, sozinho ou a dois.</h1>
          <p className="lead">Lance receitas e gastos em segundos, acompanhe as contas do mês e veja suas metas crescerem.</p>
          <div className="ctas">
            <Link href={cta.href} className="btn lime">{cta.label}</Link>
            <a href="#preco" className="btn soft">Ver preço</a>
          </div>
          <p className="mut" style={{ fontSize: 14, marginTop: 14 }}>Sem cartão para testar. Cancele quando quiser.</p>
        </div>
        <div className="phone" aria-label="Exemplo da tela inicial do app">
          <div className="scr">
            <div className="c">
              <div className="k">Sobra neste mês</div>
              <div className="n">R$ 3.750</div>
              <div className="k">Receita R$ 9.914 − gasto R$ 6.164</div>
              <div className="b"><i style={{ flex: 27, background: '#4f8bdc' }} /><i style={{ flex: 26, background: '#6aae5a' }} /><i style={{ flex: 16, background: '#4a9e98' }} /><i style={{ flex: 11, background: '#d9534f' }} /><i style={{ flex: 8, background: '#dd7330' }} /><i style={{ flex: 12, background: '#dcdcd8' }} /></div>
            </div>
            <div className="c">
              <b style={{ fontSize: 16 }}>Valores por categoria</b>
              <div className="r" style={{ marginTop: 6 }}><span>Trabalho</span><span className="p" style={{ background: '#e3f5d6', color: '#2f6b20' }}>Receita + R$ 9.700</span></div>
              <div className="r"><span>Moradia</span><span className="p" style={{ background: '#f8e1df', color: '#9b2c25' }}>Gasto − R$ 1.685</span></div>
              <div className="r"><span>Metas</span><span className="p" style={{ background: '#f8e1df', color: '#9b2c25' }}>Guardado − R$ 300</span></div>
            </div>
          </div>
          <p style={{ color: '#888', fontSize: 11, textAlign: 'center', margin: '8px 0 0' }}>Valores de exemplo</p>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>Tudo o que você precisa para fechar o mês no azul.</h2>
          <div className="feats">
            {FEATS.map(([ic, t, d]) => (
              <div className="feat" key={t}><span className="ic">{ic}</span><b>{t}</b><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap duo">
        <div>
          <h2>Finanças a dois, sem planilha compartilhada.</h2>
          <p className="mut" style={{ fontSize: 18 }}>Convide seu parceiro ou parceira por e-mail. Cada um usa a própria conta e os dois veem as mesmas finanças em tempo real.</p>
        </div>
        <ul>
          <li>Quem ganhou e quem pagou cada conta</li>
          <li>Metas do casal com progresso automático</li>
          <li>Uma assinatura só para a casa</li>
        </ul>
      </section>

      <section className="band" id="preco">
        <div className="wrap">
          <h2>Um preço simples.</h2>
          <div className="price">
            <div style={{ opacity: .8 }}>Plano mensal</div>
            <div className="v">R$ {price}<span style={{ fontSize: 18, fontWeight: 500 }}>/mês</span></div>
            <ul>
              <li>{trial} dias grátis, sem cartão</li>
              <li>Uso ilimitado no celular e no computador</li>
              <li>Inclui a pessoa convidada da casa</li>
              <li>Cancele quando quiser</li>
            </ul>
            <Link href={cta.href} className="btn lime" style={{ width: '100%' }}>{cta.label}</Link>
          </div>
        </div>
      </section>

      <section className="wrap faq">
        <h2>Perguntas frequentes</h2>
        <details><summary>Meus dados ficam seguros?</summary><p>Seus dados ficam em um banco de dados na nuvem, com conexão criptografada e regras que impedem qualquer outra conta de acessá-los. Você pode exportar ou excluir tudo quando quiser.</p></details>
        <details><summary>Preciso conectar minha conta do banco?</summary><p>Não. Você lança receitas e gastos manualmente, do seu jeito. Não pedimos senha de banco.</p></details>
        <details><summary>Funciona no iPhone e no Android?</summary><p>Sim. Abra o site no navegador e use “Adicionar à Tela de Início” para usar como um app.</p></details>
        <details><summary>O que acontece quando o teste grátis acaba?</summary><p>Você escolhe se quer assinar. Seus dados continuam guardados.</p></details>
      </section>

      <footer className="foot">
        <span>© {new Date().getFullYear()} Organizando suas finanças</span>
        <Link href="/termos">Termos de uso</Link>
        <Link href="/privacidade">Política de privacidade</Link>
      </footer>
    </div>
  );
}
