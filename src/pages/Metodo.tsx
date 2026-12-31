import { Link } from 'react-router'
import { cx, Titulo } from '../ui'

const refs: [string, string, string][] = [
  ['Dunlosky, Rawson, Marsh, Nathan & Willingham (2013). Improving students’ learning with effective learning techniques. Psychological Science in the Public Interest, 14(1), 4–58.', 'https://doi.org/10.1177/1529100612453266', 'Revisão de 10 técnicas: autoteste (prática de recuperação) e estudo espaçado receberam a maior utilidade; reler e grifar, a menor.'],
  ['Roediger & Karpicke (2006). Test-enhanced learning: taking memory tests improves long-term retention. Psychological Science, 17(3), 249–255.', 'https://pubmed.ncbi.nlm.nih.gov/16507066/', 'Quem se testou lembrou bem mais depois de uma semana do que quem só reestudou, embora reestudar passe a sensação de saber mais.'],
  ['Rowland (2014). The effect of testing versus restudy on retention: a meta-analytic review of the testing effect. Psychological Bulletin, 140(6), 1432–1463.', 'https://pubmed.ncbi.nlm.nih.gov/25150680/', 'Meta-análise do efeito do teste sobre o reestudo.'],
  ['Cepeda, Pashler, Vul, Wixted & Rohrer (2006). Distributed practice in verbal recall tasks: a review and quantitative synthesis. Psychological Bulletin, 132(3), 354–380.', 'https://doi.org/10.1037/0033-2909.132.3.354', '839 avaliações em 317 experimentos: espaçar o estudo ajuda, e o intervalo ideal cresce com o tempo até a prova.'],
  ['Cepeda, Vul, Rohrer, Wixted & Pashler (2008). Spacing effects in learning: a temporal ridgeline of optimal retention. Psychological Science, 19(11), 1095–1102.', 'https://doi.org/10.1111/j.1467-9280.2008.02209.x', 'Mais de 1.350 pessoas: o intervalo ideal entre revisões foi cerca de 20–40% do prazo até o teste (prazo de 1 semana) e 5–10% (prazo de 1 ano).'],
  ['Rohrer & Taylor (2007). The shuffling of mathematics problems improves learning. Instructional Science.', 'https://www.gwern.net/doc/psychology/spaced-repetition/2007-rohrer.pdf', 'Alternar tipos de problema (intercalar) rendeu muito mais no teste final do que agrupar por tipo.'],
]

export default function Metodo() {
  return (
    <div className="max-w-3xl space-y-5">
      <Titulo>Como estudar com evidência</Titulo>
      <p className="text-slate-600">Resumo do que a pesquisa em psicologia cognitiva mostra sobre aprender e reter, e como cada ponto aparece nesta plataforma. Honestidade primeiro: quase tudo vem de experimentos com estudantes, não de concurseiros; é a melhor evidência disponível, mas não garante resultado individual (os próprios autores da revisão de 2013 dizem que não é uma panaceia).</p>

      <section className={cx.cartao}>
        <h2 className="mb-1 font-semibold">1. Teste-se em vez de reler <span className="text-xs font-normal text-slate-500">(prática de recuperação)</span></h2>
        <p className="text-sm">Tentar lembrar a resposta fortalece a memória mais do que ler de novo, e o efeito dura semanas ou meses. Reler e grifar rendem pouco. Por isso a plataforma gira em torno de <Link className="underline" to="/resolver">resolver questões</Link> com correção imediata; use o texto da lei e o material para <i>corrigir</i> o que errou, não como principal forma de estudar.</p>
      </section>
      <section className={cx.cartao}>
        <h2 className="mb-1 font-semibold">2. Espace as revisões</h2>
        <p className="text-sm">Estudar o mesmo conteúdo em dias diferentes retém mais do que concentrar tudo numa sessão. Quanto mais longe a prova, maior o intervalo ideal: de 20–40% do prazo (prova em 1 semana) a 5–10% (prova em 1 ano). A <Link className="underline" to="/revisao">Revisão do dia</Link> faz isso por você: errou, volta amanhã; acertou, volta em 3, 7, 14 e 30 dias. Esses degraus são uma regra prática inspirada nos estudos, não um valor medido para concursos.</p>
      </section>
      <section className={cx.cartao}>
        <h2 className="mb-1 font-semibold">3. Misture os assuntos <span className="text-xs font-normal text-slate-500">(intercalação)</span></h2>
        <p className="text-sm">Alternar tipos de questão parece mais difícil e dá menos sensação de progresso, mas melhora o resultado final, porque você treina a reconhecer <i>qual</i> regra aplicar. Em <Link className="underline" to="/resolver">Resolver</Link>, deixe a matéria em “Todas” e a lista sai misturada; foque numa matéria só quando precisar reforçar uma lacuna.</p>
      </section>
      <section className={cx.cartao}>
        <h2 className="mb-1 font-semibold">4. Use o erro e meça o que realmente sabe</h2>
        <p className="text-sm">A sensação de “já sei” engana (reestudar aumenta a confiança sem aumentar o que se lembra). O painel mostra a taxa de acerto real por matéria, assunto e banca, e “Onde focar” aponta as matérias mais fracas. Revisar as erradas e sinalizar questões com problema mantém o banco confiável.</p>
      </section>
      <section className={cx.cartao}>
        <h2 className="mb-1 font-semibold">Como aplicar numa semana</h2>
        <ul className="list-disc pl-5 text-sm">
          <li>Todo dia: abra a <Link className="underline" to="/revisao">Revisão do dia</Link> primeiro (o que está vencendo), depois uma lista nova misturada.</li>
          <li>Sessões curtas e frequentes valem mais do que uma maratona por semana.</li>
          <li>Defina uma <Link className="underline" to="/metas">meta semanal</Link> modesta e mantenha; aumente só se estiver batendo com folga.</li>
          <li>Priorize o que mais cai: Português, Raciocínio Lógico, Informática, Constitucional e Administrativo aparecem em quase todo concurso de nível médio.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Referências</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {refs.map(([titulo, url, nota]) => (
            <li key={url}><a className="text-indigo-700 underline" href={url} target="_blank" rel="noreferrer">{titulo}</a><br /><span className="text-slate-600">{nota}</span></li>
          ))}
        </ol>
      </section>
    </div>
  )
}
