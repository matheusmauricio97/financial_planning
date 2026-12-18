import Link from 'next/link';

const COMING = [
  ['Agenda do dia', 'Tarefas com horário e prioridade, que você marca como feitas.'],
  ['Rotina', 'Hábitos que se repetem por dia da semana, com sequência de dias seguidos.'],
  ['Listas', 'Mercado, autocuidado, regras da casa — compartilhadas com quem mora com você.'],
  ['Tudo conectado', 'Contas a pagar viram tarefas, e tudo aparece no Calendário e na tela Hoje.'],
];

export default function Tarefas() {
  return (
    <>
      <section className="card w soon">
        <span className="tag">Em construção</span>
        <h2 style={{ fontSize: 30, margin: '12px 0 8px' }}>Tarefas está chegando</h2>
        <p className="mut" style={{ margin: 0, maxWidth: '52ch' }}>Enquanto isso, suas finanças já estão completas. Veja o que vem nesta área:</p>
      </section>
      {COMING.map(([t, d]) => (
        <section className="card" key={t}>
          <h2 style={{ fontSize: 20, marginBottom: 6 }}>{t}</h2>
          <p className="mut" style={{ margin: 0 }}>{d}</p>
        </section>
      ))}
      <Link href="/app/financas" className="go w">Ir para Finanças</Link>
    </>
  );
}
