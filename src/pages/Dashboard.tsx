import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ContinuarAssistindo } from '../components/ContinuarAssistindo'
import { lerTudo } from '../lib/paginar'
import {
  eventosDeRespostas, eventosDeSessoes, evolucaoSemanal, formatarMinutos, porAssuntoEBanca, porMateria, progressoMetas, resumo,
  semanaAtualVsAnterior, sugestaoFoco, type Meta, type RespostaBruta, type SessaoBruta,
} from '../lib/stats'
import { supabase } from '../lib/supabase'
import type { Materia, Topico } from '../lib/tipos'
import { cx, Erro, formatarData, hojeLocal, Titulo } from '../ui'

const pct = (n: number | null) => (n === null ? '—' : `${n.toFixed(0)}%`)

function Cartao({ titulo, valor, sub }: { titulo: string; valor: string; sub?: string }) {
  return <div className={cx.cartao}><p className="text-xs uppercase text-slate-500">{titulo}</p><p className="text-2xl font-semibold">{valor}</p>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>
}

function Barra({ rotulo, feito, alvo, texto }: { rotulo: string; feito: number; alvo: number; texto: string }) {
  const p = Math.min(100, (feito / alvo) * 100)
  return (
    <div className="mb-2">
      <div className="flex justify-between text-sm"><span>{rotulo}</span><span>{texto}{feito >= alvo ? ' — meta batida!' : ''}</span></div>
      <div className="h-2 rounded bg-slate-200"><div className={`h-2 rounded ${feito >= alvo ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${p}%` }} /></div>
    </div>
  )
}

export default function Dashboard() {
  const [dados, setDados] = useState<{ sessoes: SessaoBruta[]; respostas: RespostaBruta[]; materias: Materia[]; topicos: Topico[]; meta: Meta | null } | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      lerTudo<SessaoBruta>((de, ate) => supabase.from('sessoes').select('data,materia_id,minutos,questoes,acertos').order('id').range(de, ate)),
      lerTudo<RespostaBruta>((de, ate) => supabase.from('respostas').select('respondida_em,correta,questoes(materia_id,topico_id,anulada,provas(banca))').order('id').range(de, ate) as never),
      supabase.from('materias').select('id,nome'),
      supabase.from('topicos').select('id,materia_id,nome,concluido'),
      supabase.from('metas').select('meta_minutos,meta_questoes,meta_acerto').maybeSingle(),
    ]).then(([sessoes, respostas, m, t, meta]) => setDados({ sessoes, respostas, materias: m.data ?? [], topicos: t.data ?? [], meta: meta.data }), (e) => setErro(e.message))
  }, [])

  const hoje = hojeLocal()
  const c = useMemo(() => {
    if (!dados) return null
    const eventos = [...eventosDeSessoes(dados.sessoes), ...eventosDeRespostas(dados.respostas)]
    const nomes = new Map(dados.materias.map((m) => [m.id, m.nome]))
    const linhas = porMateria(eventos)
    const sem = semanaAtualVsAnterior(eventos, hoje)
    return {
      eventos, nomes, linhas, sem, total: resumo(eventos), semanas: evolucaoSemanal(eventos, hoje),
      foco: sugestaoFoco(linhas, nomes), ...porAssuntoEBanca(eventos), metas: progressoMetas(dados.meta, sem.atual),
    }
  }, [dados, hoje])

  if (erro) return <Erro msg={erro} />
  if (!dados || !c) return <p className="text-slate-500">Carregando…</p>
  if (c.eventos.length === 0)
    return (
      <div><Titulo>Painel</Titulo>
        <ContinuarAssistindo />
        <div className={cx.cartao}><p className="mb-2">Ainda não há dados para mostrar.</p>
          <p className="text-sm text-slate-600">Comece <Link className="text-indigo-700 underline" to="/resolver">resolvendo questões</Link> ou <Link className="text-indigo-700 underline" to="/registrar">registrando uma sessão de estudo</Link>. As estatísticas aparecem aqui sozinhas.</p></div>
      </div>
    )

  const topNome = (id: string | null) => (id === null ? 'Sem assunto' : dados.topicos.find((t) => t.id === id)?.nome ?? '—')
  const metaHoras = dados.meta?.meta_minutos ? dados.meta.meta_minutos / 60 : null
  const grafico = c.semanas.map((s) => ({ semana: formatarData(s.semana).slice(0, 5), horas: +(s.minutos / 60).toFixed(1), taxa: s.taxa === null ? null : +s.taxa.toFixed(0) }))
  const { atual, anterior } = c.sem
  const dif = (a: number, b: number) => (b === 0 ? '' : ` (${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}% vs. semana passada)`)

  return (
    <div className="space-y-6">
      <Titulo>Painel</Titulo>
      <ContinuarAssistindo />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cartao titulo="Tempo estudado" valor={formatarMinutos(c.total.minutos)} sub="soma das sessões registradas" />
        <Cartao titulo="Questões resolvidas" valor={String(c.total.questoes)} sub={`${c.total.acertos} acertos`} />
        <Cartao titulo="Taxa de acerto" valor={pct(c.total.taxa)} />
        <Cartao titulo="Esta semana" valor={formatarMinutos(atual.minutos)} sub={`${atual.questoes} questões, acerto ${pct(atual.taxa)}${dif(atual.minutos, anterior.minutos)}`} />
      </div>

      <section className={cx.cartao}>
        <h2 className="mb-2 font-semibold">Metas da semana</h2>
        {!dados.meta || (c.metas.minutos === null && c.metas.questoes === null && c.metas.acerto === null) ? (
          <p className="text-sm text-slate-600">Sem metas definidas. <Link className="text-indigo-700 underline" to="/metas">Definir metas</Link> (opcional).</p>
        ) : (
          <>
            {c.metas.minutos && <Barra rotulo="Horas" feito={c.metas.minutos.feito} alvo={c.metas.minutos.alvo} texto={`${formatarMinutos(c.metas.minutos.feito)} de ${formatarMinutos(c.metas.minutos.alvo)}`} />}
            {c.metas.questoes && <Barra rotulo="Questões" feito={c.metas.questoes.feito} alvo={c.metas.questoes.alvo} texto={`${c.metas.questoes.feito} de ${c.metas.questoes.alvo}`} />}
            {c.metas.acerto && <p className="text-sm">Taxa de acerto: {c.metas.acerto.atual === null ? 'sem questões nesta semana' : `${pct(c.metas.acerto.atual)} (meta ${c.metas.acerto.alvo}%)`}{c.metas.acerto.batida ? ' — meta batida!' : ''}</p>}
          </>
        )}
      </section>

      <section className={cx.cartao}>
        <h2 className="mb-2 font-semibold">Últimas 12 semanas</h2>
        <div className="h-64">
          <ResponsiveContainer>
            <ComposedChart data={grafico}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="semana" /><YAxis yAxisId="h" unit="h" /><YAxis yAxisId="t" orientation="right" domain={[0, 100]} unit="%" />
              <Tooltip /><Legend />
              <Bar yAxisId="h" dataKey="horas" name="Horas" fill="#6366f1" />
              <Line yAxisId="t" dataKey="taxa" name="Taxa de acerto" stroke="#16a34a" connectNulls={false} />
              {metaHoras !== null && <ReferenceLine yAxisId="h" y={metaHoras} stroke="#f59e0b" strokeDasharray="4 4" label="Meta de horas" ifOverflow="extendDomain" />}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {c.foco.length > 0 && (
        <section className={cx.cartao}>
          <h2 className="mb-1 font-semibold">Onde focar</h2>
          <p className="mb-2 text-sm text-slate-600">Matérias com menor taxa de acerto (mínimo de 10 questões).</p>
          <ol className="list-decimal pl-5 text-sm">{c.foco.map((f) => <li key={f.materiaId}>{c.nomes.get(f.materiaId)} — {pct(f.taxa)} em {f.questoes} questões</li>)}</ol>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Tabela titulo="Por matéria" linhas={c.linhas.map((l) => [c.nomes.get(l.materiaId) ?? '—', l])} />
        <Tabela titulo="Por assunto" linhas={c.porAssunto.map((l) => [topNome(l.topicoId), l])} vazio="Responda questões para ver o desempenho por assunto." />
        <Tabela titulo="Por banca" linhas={c.porBanca.map((l) => [l.banca, l])} vazio="Responda questões para ver o desempenho por banca." />
      </div>
    </div>
  )
}

function Tabela({ titulo, linhas, vazio }: { titulo: string; linhas: [string, { minutos: number; questoes: number; taxa: number | null }][]; vazio?: string }) {
  return (
    <section className={cx.cartao}>
      <h2 className="mb-2 font-semibold">{titulo}</h2>
      {linhas.length === 0 ? <p className="text-sm text-slate-500">{vazio}</p> : (
        <table className="w-full text-sm"><thead className="text-left text-slate-500"><tr><th>Nome</th><th>Tempo</th><th>Questões</th><th>Acerto</th></tr></thead>
          <tbody>{linhas.map(([n, l]) => <tr key={n} className="border-t"><td className="py-1 pr-2">{n}</td><td>{l.minutos ? formatarMinutos(l.minutos) : '—'}</td><td>{l.questoes}</td><td>{pct(l.taxa)}</td></tr>)}</tbody></table>
      )}
    </section>
  )
}
