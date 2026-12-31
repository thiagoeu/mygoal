import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { supabase } from '../lib/supabase'
import type { Materia, Prova, QuestaoCompleta, Topico } from '../lib/tipos'
import { cx, Erro, Rotulo, Titulo } from '../ui'
import { QuestaoView } from './QuestaoView'

type Resultado = { questao: QuestaoCompleta; resposta: string | null; correta: boolean | null }

export default function Resolver() {
  const estado = useLocation().state as { ids?: string[]; materia?: string } | null
  const idsRevisao = estado?.ids
  const [materias, setMaterias] = useState<Materia[]>([])
  const [topicos, setTopicos] = useState<Topico[]>([])
  const [provas, setProvas] = useState<Prova[]>([])
  const [f, setF] = useState({ banca: '', materia: estado?.materia ?? '', topico: '', ano: '', qtd: '10', naoResolvidas: false, erradas: false })
  const [lista, setLista] = useState<QuestaoCompleta[] | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [i, setI] = useState(0)
  const [escolha, setEscolha] = useState<string | null>(null)
  const [resultados, setResultados] = useState<Resultado[]>([])
  const [mostrarErradas, setMostrarErradas] = useState(false)

  useEffect(() => {
    supabase.from('materias').select('id,nome').order('nome').then(({ data }) => setMaterias(data ?? []))
    supabase.from('topicos').select('id,materia_id,nome,concluido').then(({ data }) => setTopicos(data ?? []))
    supabase.from('provas').select('id,banca,orgao,cargo,ano,tipo').then(({ data }) => setProvas(data ?? []))
    if (idsRevisao?.length) // vindo de "Revisão do dia": abre direto essas questões
      supabase.from('questoes').select('*, provas(id,banca,orgao,cargo,ano,tipo), textos(conteudo)').in('id', idsRevisao).then(({ data }) => {
        const porId = new Map((data as unknown as QuestaoCompleta[]).map((q) => [q.id, q]))
        setLista(idsRevisao.flatMap((id) => (porId.has(id) ? [porId.get(id)!] : [])))
      })
  }, [idsRevisao])

  async function montar() {
    setErro(null); setAviso(null)
    const qtd = Number(f.qtd)
    if (!Number.isInteger(qtd) || qtd < 1 || qtd > 100) return setErro('A quantidade vai de 1 a 100.')
    const { data: sorteadas, error } = await supabase.rpc('montar_lista', {
      p_banca: f.banca || null, p_materia: f.materia || null, p_topico: f.topico || null, p_ano: f.ano ? Number(f.ano) : null,
      p_qtd: qtd, p_somente_nao_resolvidas: f.naoResolvidas, p_somente_erradas: f.erradas,
    })
    if (error) return setErro(error.message)
    if (!sorteadas?.length) return setAviso('Nenhuma questão encontrada com esses filtros. Tente afrouxar os filtros ou importar mais provas.')
    const ids = (sorteadas as { id: string }[]).map((q) => q.id)
    const { data, error: e2 } = await supabase.from('questoes').select('*, provas(id,banca,orgao,cargo,ano,tipo), textos(conteudo)').in('id', ids)
    if (e2) return setErro(e2.message)
    const porId = new Map((data as unknown as QuestaoCompleta[]).map((q) => [q.id, q]))
    setLista(ids.map((id) => porId.get(id)!))
    setI(0); setEscolha(null); setResultados([]); setMostrarErradas(false)
    if (ids.length < qtd) setAviso(`Só há ${ids.length} questão(ões) disponíveis com esses filtros (você pediu ${qtd}).`)
  }

  const atual = lista?.[i]
  const jaRespondida = atual ? resultados.find((r) => r.questao.id === atual.id) : undefined

  async function responder() {
    if (!atual || !escolha) return
    const { data, error } = await supabase.from('respostas').insert({ questao_id: atual.id, resposta: escolha }).select('correta').single()
    if (error) return setErro(error.message)
    setErro(null)
    setResultados([...resultados, { questao: atual, resposta: escolha, correta: data.correta }]) // a correção vem do banco
  }

  async function sinalizar() {
    if (!atual) return
    const motivo = prompt('O que há de errado com esta questão? (será enviada para a fila de revisão)')?.trim()
    if (!motivo) return
    const { error } = await supabase.from('questoes').update({ status: 'revisar', motivo_revisao: `sinalizada: ${motivo}` }).eq('id', atual.id)
    if (error) return setErro(error.message)
    setResultados([...resultados, { questao: atual, resposta: null, correta: null }])
    proxima()
  }

  const proxima = () => { setEscolha(null); setI(i + 1) }

  if (!lista || (lista && aviso && !lista.length))
    return (
      <div className="max-w-2xl">
        <Titulo>Resolver questões</Titulo>
        <div className="grid grid-cols-2 gap-3">
          <Rotulo texto="Banca"><select className={cx.campo} value={f.banca} onChange={(e) => setF({ ...f, banca: e.target.value })}><option value="">Todas</option>{[...new Set(provas.map((p) => p.banca))].map((b) => <option key={b}>{b}</option>)}</select></Rotulo>
          <Rotulo texto="Ano"><select className={cx.campo} value={f.ano} onChange={(e) => setF({ ...f, ano: e.target.value })}><option value="">Todos</option>{[...new Set(provas.map((p) => p.ano))].sort().map((a) => <option key={a}>{a}</option>)}</select></Rotulo>
          <Rotulo texto="Matéria"><select className={cx.campo} value={f.materia} onChange={(e) => setF({ ...f, materia: e.target.value, topico: '' })}><option value="">Todas</option>{materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Rotulo>
          <Rotulo texto="Assunto"><select className={cx.campo} value={f.topico} onChange={(e) => setF({ ...f, topico: e.target.value })}><option value="">Todos</option>{topicos.filter((t) => t.materia_id === f.materia).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></Rotulo>
          <Rotulo texto="Quantidade (1 a 100)"><input type="number" min={1} max={100} className={cx.campo} value={f.qtd} onChange={(e) => setF({ ...f, qtd: e.target.value })} /></Rotulo>
        </div>
        <div className="mt-3 space-y-1 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.naoResolvidas} onChange={(e) => setF({ ...f, naoResolvidas: e.target.checked })} /> Só as que ainda não resolvi</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.erradas} onChange={(e) => setF({ ...f, erradas: e.target.checked })} /> Só as que errei na última vez</label>
        </div>
        <div className="mt-3 space-y-2"><Erro msg={erro} />{aviso && <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{aviso}</p>}
          <button className={cx.botao} onClick={montar}>Montar lista</button>
          {materias.length === 0 && <p className="text-sm text-slate-600">Dica: importe uma prova primeiro (veja <Link className="underline" to="/questoes">Questões</Link>).</p>}
        </div>
      </div>
    )

  if (!atual || i >= lista.length) {
    const respondidas = resultados.filter((r) => r.correta !== null)
    const acertos = respondidas.filter((r) => r.correta).length
    const porMateria = new Map<string, [number, number]>()
    for (const r of respondidas) { const n = materias.find((m) => m.id === r.questao.materia_id)?.nome ?? '—'; const [a, t] = porMateria.get(n) ?? [0, 0]; porMateria.set(n, [a + (r.correta ? 1 : 0), t + 1]) }
    const erradas = respondidas.filter((r) => !r.correta)
    return (
      <div className="max-w-2xl">
        <Titulo>Resumo da lista</Titulo>
        <div className={cx.cartao}>
          <p className="text-lg">{acertos} de {respondidas.length} certas ({respondidas.length ? Math.round((acertos / respondidas.length) * 100) : 0}%)</p>
          <ul className="mt-2 text-sm">{[...porMateria].map(([n, [a, t]]) => <li key={n}>{n}: {a}/{t}</li>)}</ul>
        </div>
        <div className="mt-3 flex gap-2">
          <button className={cx.botao} onClick={() => { setLista(null); setAviso(null) }}>Nova lista</button>
          {erradas.length > 0 && <button className={cx.botao2} onClick={() => setMostrarErradas(!mostrarErradas)}>{mostrarErradas ? 'Esconder' : 'Revisar'} as {erradas.length} erradas</button>}
          <Link to="/" className={cx.botao2}>Ver painel</Link>
        </div>
        {mostrarErradas && <ul className="mt-4 space-y-3">{erradas.map((r) => <li key={r.questao.id} className={cx.cartao}><QuestaoView q={r.questao} escolhida={r.resposta} revelar /></li>)}</ul>}
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-2 flex items-center text-sm text-slate-500">
        <span>Questão {i + 1} de {lista.length} · {atual.provas?.banca.toUpperCase()} {atual.provas?.orgao} {atual.provas?.ano} · {materias.find((m) => m.id === atual.materia_id)?.nome}</span>
        <button className="ml-auto underline" onClick={() => setLista(null)}>Sair da lista</button>
      </div>
      <div className={cx.cartao}>
        <QuestaoView q={atual} escolhida={jaRespondida?.resposta ?? escolha} onEscolher={setEscolha} revelar={!!jaRespondida} />
        <div className="mt-4 space-y-2">
          <Erro msg={erro} />
          {jaRespondida ? (
            <>
              <p className={jaRespondida.correta ? 'font-medium text-green-700' : 'font-medium text-red-700'}>{jaRespondida.correta ? 'Você acertou!' : `Você errou. O gabarito é ${atual.gabarito}.`}</p>
              <button className={cx.botao} onClick={proxima}>{i + 1 < lista.length ? 'Próxima' : 'Ver resumo'}</button>
            </>
          ) : (
            <div className="flex gap-2"><button className={cx.botao} disabled={!escolha} onClick={responder}>Responder</button><button className={cx.botao2} onClick={sinalizar}>Sinalizar problema</button></div>
          )}
        </div>
      </div>
    </div>
  )
}
