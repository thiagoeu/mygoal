import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { lerTudo } from '../lib/paginar'
import { devidas, type RespostaQuestao } from '../lib/revisao'
import { supabase } from '../lib/supabase'
import type { Materia } from '../lib/tipos'
import { cx, Erro, hojeLocal, Titulo } from '../ui'

type Linha = RespostaQuestao & { questoes: { materia_id: string | null; status: string; anulada: boolean } | null }

export default function Revisao() {
  const nav = useNavigate()
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const [materias, setMaterias] = useState<Materia[]>([])
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    lerTudo<Linha>((de, ate) => supabase.from('respostas').select('questao_id,correta,respondida_em,questoes(materia_id,status,anulada)').order('id').range(de, ate) as never).then(setLinhas, (e) => setErro(e.message))
    supabase.from('materias').select('id,nome').then(({ data }) => setMaterias(data ?? []))
  }, [])

  if (erro) return <Erro msg={erro} />
  if (!linhas) return <p className="text-slate-500">Carregando…</p>
  const validas = linhas.filter((l) => l.questoes && l.questoes.status === 'ok' && !l.questoes.anulada)
  const materiaDe = new Map(validas.map((l) => [l.questao_id, l.questoes!.materia_id]))
  const lista = devidas(validas, hojeLocal())
  const porMateria = new Map<string, number>()
  for (const d of lista) { const n = materias.find((m) => m.id === materiaDe.get(d.questaoId))?.nome ?? '—'; porMateria.set(n, (porMateria.get(n) ?? 0) + 1) }

  return (
    <div className="max-w-2xl">
      <Titulo>Revisão do dia</Titulo>
      <p className="mb-4 text-sm text-slate-600">Questões que você já respondeu e que está na hora de rever: as que errou voltam no dia seguinte, e cada acerto seguido espaça mais a próxima revisão (1, 3, 7, 14 e 30 dias). Veja a base científica em <Link className="underline" to="/metodo">Método</Link>.</p>
      {lista.length === 0 ? (
        <div className={cx.cartao}>{validas.length === 0 ? <>Você ainda não respondeu nenhuma questão. Comece por <Link className="text-indigo-700 underline" to="/resolver">Resolver</Link>.</> : 'Nada para revisar hoje. Volte amanhã ou resolva questões novas.'}</div>
      ) : (
        <div className={cx.cartao}>
          <p className="text-lg font-medium">{lista.length} questão(ões) para revisar hoje</p>
          <ul className="mt-2 text-sm text-slate-600">{[...porMateria].map(([n, c]) => <li key={n}>{n}: {c}</li>)}</ul>
          <button className={cx.botao + ' mt-3'} onClick={() => nav('/resolver', { state: { ids: lista.slice(0, 50).map((d) => d.questaoId) } })}>Revisar agora{lista.length > 50 ? ' (as 50 mais atrasadas)' : ''}</button>
        </div>
      )}
    </div>
  )
}
