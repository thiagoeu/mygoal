import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Materia, Prova, QuestaoCompleta, Topico } from '../lib/tipos'
import { supabase } from '../lib/supabase'
import { cx, Erro, Rotulo, Titulo } from '../ui'
import { QuestaoView } from './QuestaoView'

const POR_PAGINA = 20
const LETRAS = ['A', 'B', 'C', 'D', 'E']

function Editor({ q, materias, topicos, onSalvo, onCancelar }: { q: QuestaoCompleta; materias: Materia[]; topicos: Topico[]; onSalvo: () => void; onCancelar: () => void }) {
  const [f, setF] = useState({ enunciado: q.enunciado, gabarito: q.gabarito ?? '', materia_id: q.materia_id ?? '', topico_id: q.topico_id ?? '', status: q.status, anulada: q.anulada })
  const [alt, setAlt] = useState<Record<string, string>>(q.alternativas ?? {})
  const [erro, setErro] = useState<string | null>(null)

  async function salvar() {
    const multipla = q.tipo === 'multipla_escolha'
    if (!f.enunciado.trim()) return setErro('O enunciado não pode ficar vazio.')
    // A–D obrigatórias; E é opcional (provas de 4 alternativas, como IBFC e Vunesp)
    if (multipla && LETRAS.slice(0, 4).some((l) => !alt[l]?.trim())) return setErro('Preencha ao menos as alternativas A a D.')
    const alts = Object.fromEntries(Object.entries(alt).filter(([, v]) => v?.trim()))
    if (f.gabarito && (multipla ? !(f.gabarito in alts) : !['C', 'E'].includes(f.gabarito))) return setErro('O gabarito precisa ser uma das alternativas.')
    if (f.status === 'ok') {
      if (!f.materia_id) return setErro('Para marcar como "ok", escolha a matéria.')
      if (!f.anulada && !f.gabarito) return setErro('Para marcar como "ok", informe o gabarito (ou marque como anulada).')
    }
    const mudouMateria = f.materia_id !== (q.materia_id ?? '')
    const { error } = await supabase.from('questoes').update({
      enunciado: f.enunciado.trim(), alternativas: multipla ? alts : null, gabarito: f.anulada ? null : f.gabarito || null, anulada: f.anulada,
      materia_id: f.materia_id || null, topico_id: mudouMateria ? null : f.topico_id || null,
      assunto_confirmado: mudouMateria ? false : f.topico_id !== (q.topico_id ?? '') ? true : q.assunto_confirmado,
      status: f.status, motivo_revisao: f.status === 'ok' ? null : q.motivo_revisao,
    }).eq('id', q.id)
    if (error) return setErro(error.message)
    onSalvo()
  }

  return (
    <div className="mt-3 space-y-3 rounded-md border border-indigo-200 bg-indigo-50/40 p-3">
      <Rotulo texto="Enunciado"><textarea className={cx.campo} rows={5} value={f.enunciado} onChange={(e) => setF({ ...f, enunciado: e.target.value })} /></Rotulo>
      {q.tipo === 'multipla_escolha' && LETRAS.map((l) => (
        <Rotulo key={l} texto={`Alternativa ${l}`}><textarea className={cx.campo} rows={2} value={alt[l] ?? ''} onChange={(e) => setAlt({ ...alt, [l]: e.target.value })} /></Rotulo>
      ))}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Rotulo texto="Gabarito"><select className={cx.campo} value={f.gabarito} disabled={f.anulada} onChange={(e) => setF({ ...f, gabarito: e.target.value })}><option value="">—</option>{(q.tipo === 'certo_errado' ? ['C', 'E'] : LETRAS).map((l) => <option key={l}>{l}</option>)}</select></Rotulo>
        <Rotulo texto="Matéria"><select className={cx.campo} value={f.materia_id} onChange={(e) => setF({ ...f, materia_id: e.target.value, topico_id: '' })}><option value="">—</option>{materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Rotulo>
        <Rotulo texto="Assunto"><select className={cx.campo} value={f.topico_id} onChange={(e) => setF({ ...f, topico_id: e.target.value })}><option value="">Sem assunto</option>{topicos.filter((t) => t.materia_id === f.materia_id).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></Rotulo>
        <Rotulo texto="Status"><select className={cx.campo} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as 'ok' | 'revisar' })}><option value="ok">ok</option><option value="revisar">revisar</option></select></Rotulo>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.anulada} onChange={(e) => setF({ ...f, anulada: e.target.checked })} /> Questão anulada (não entra em listas)</label>
      <Erro msg={erro} />
      <div className="flex gap-2"><button className={cx.botao} onClick={salvar}>Salvar</button><button className={cx.botao2} onClick={onCancelar}>Cancelar</button></div>
    </div>
  )
}

export default function Questoes() {
  const [params, setParams] = useSearchParams()
  const filtro = { banca: params.get('banca') ?? '', orgao: params.get('orgao') ?? '', ano: params.get('ano') ?? '', materia: params.get('materia') ?? '', topico: params.get('topico') ?? '', status: params.get('status') ?? '' }
  const pagina = Number(params.get('pagina') ?? 1)
  const [lista, setLista] = useState<QuestaoCompleta[] | null>(null)
  const [total, setTotal] = useState(0)
  const [provas, setProvas] = useState<Prova[]>([])
  const [materias, setMaterias] = useState<Materia[]>([])
  const [topicos, setTopicos] = useState<Topico[]>([])
  const [editando, setEditando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const mudar = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'pagina') p.delete('pagina'); setParams(p) }

  const carregar = useCallback(async () => {
    let q = supabase.from('questoes').select('*, provas!inner(id,banca,orgao,cargo,ano,tipo), textos(conteudo)', { count: 'exact' })
    if (filtro.banca) q = q.eq('provas.banca', filtro.banca)
    if (filtro.orgao) q = q.eq('provas.orgao', filtro.orgao)
    if (filtro.ano) q = q.eq('provas.ano', Number(filtro.ano))
    if (filtro.materia) q = q.eq('materia_id', filtro.materia)
    if (filtro.topico === 'nenhum') q = q.is('topico_id', null)
    else if (filtro.topico) q = q.eq('topico_id', filtro.topico)
    if (filtro.status) q = q.eq('status', filtro.status)
    const de = (pagina - 1) * POR_PAGINA
    const { data, count, error } = await q.order('prova_id').order('numero').range(de, de + POR_PAGINA - 1)
    if (error) return setErro(error.message)
    setErro(null)
    setLista(data as unknown as QuestaoCompleta[])
    setTotal(count ?? 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  useEffect(() => { void carregar() }, [carregar])
  useEffect(() => {
    supabase.from('provas').select('id,banca,orgao,cargo,ano,tipo').then(({ data }) => setProvas(data ?? []))
    supabase.from('materias').select('id,nome').order('nome').then(({ data }) => setMaterias(data ?? []))
    supabase.from('topicos').select('id,materia_id,nome,concluido').then(({ data }) => setTopicos(data ?? []))
  }, [])

  const uniq = (xs: (string | number)[]) => [...new Set(xs)].sort()
  const nomeMateria = (id: string | null) => materias.find((m) => m.id === id)?.nome ?? 'Sem matéria'
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  async function excluir(q: QuestaoCompleta) {
    const { count } = await supabase.from('respostas').select('id', { count: 'exact', head: true }).eq('questao_id', q.id)
    if (!confirm(`Excluir a questão ${q.numero}?${count ? ` Isso apaga também ${count} resposta(s) sua(s).` : ''}`)) return
    const { error } = await supabase.from('questoes').delete().eq('id', q.id)
    setErro(error?.message ?? null)
    if (!error) void carregar()
  }

  async function definirAssunto(q: QuestaoCompleta, topico: string | null, confirmar = true) {
    const { error } = await supabase.from('questoes').update({ topico_id: topico, assunto_confirmado: topico ? confirmar : false }).eq('id', q.id)
    setErro(error?.message ?? null)
    if (!error) void carregar()
  }

  const sel = (k: keyof typeof filtro, rotulo: string, opcoes: [string, string][]) => (
    <select aria-label={rotulo} className={cx.campo} value={filtro[k]} onChange={(e) => mudar(k, e.target.value)}><option value="">{rotulo}</option>{opcoes.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
  )

  return (
    <div>
      <div className="flex items-start justify-between"><Titulo>Banco de questões</Titulo><Link to="/questoes/nova" className={cx.botao}>Nova questão</Link></div>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
        {sel('banca', 'Banca', uniq(provas.map((p) => p.banca)).map((b) => [String(b), String(b)]))}
        {sel('orgao', 'Órgão', uniq(provas.map((p) => p.orgao)).map((b) => [String(b), String(b)]))}
        {sel('ano', 'Ano', uniq(provas.map((p) => p.ano)).map((b) => [String(b), String(b)]))}
        {sel('materia', 'Matéria', materias.map((m) => [m.id, m.nome]))}
        {sel('topico', 'Assunto', [['nenhum', 'Sem assunto'], ...topicos.filter((t) => !filtro.materia || t.materia_id === filtro.materia).map((t): [string, string] => [t.id, t.nome])])}
        {sel('status', 'Status', [['ok', 'ok'], ['revisar', 'Para revisar']])}
        <button className={cx.botao2} onClick={() => setParams({})}>Limpar filtros</button>
      </div>
      <Erro msg={erro} />
      <p className="mb-3 text-sm text-slate-600">{lista ? `${total} questão(ões) encontrada(s)` : 'Carregando…'}{filtro.status === 'revisar' ? ' — fila de revisão: corrija e marque como "ok" para liberar a questão nas listas.' : ''}</p>
      {lista && total === 0 && !Object.values(filtro).some(Boolean) && (
        <div className={cx.cartao}>O banco está vazio. Importe uma prova com o importador (<code>python -m importador extrair … && python -m importador enviar …</code>; veja o README do importador).</div>
      )}
      {lista && total === 0 && Object.values(filtro).some(Boolean) && <p className="text-slate-600">Nenhuma questão com esses filtros.</p>}
      <ul className="space-y-3">
        {lista?.map((q) => {
          const t = topicos.find((x) => x.id === q.topico_id)
          const assunto = !t ? 'sem assunto' : q.assunto_confirmado ? `${t.nome} (confirmado)` : `${t.nome} (sugerido)`
          return (
            <li key={q.id} className={cx.cartao}>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{q.provas?.banca.toUpperCase()} · {q.provas?.orgao} · {q.provas?.ano} · questão {q.numero}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5">{nomeMateria(q.materia_id)}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5">{assunto}</span>
                {q.anulada && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">anulada</span>}
                {q.status === 'revisar' && <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-800">revisar: {q.motivo_revisao ?? 'sem motivo'}</span>}
              </div>
              <QuestaoView q={q} revelar escolhida={null} />
              <p className="mt-2 text-sm">Gabarito: <b>{q.anulada ? 'anulada' : q.gabarito ?? 'sem gabarito'}</b></p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <button className={cx.botao2} onClick={() => setEditando(editando === q.id ? null : q.id)}>{editando === q.id ? 'Fechar' : 'Editar'}</button>
                <button className={cx.perigo} onClick={() => excluir(q)}>Excluir</button>
                {q.materia_id && (
                  <select aria-label="Assunto" className={cx.campo + ' max-w-56'} value={q.topico_id ?? ''} onChange={(e) => definirAssunto(q, e.target.value || null)}>
                    <option value="">Sem assunto</option>{topicos.filter((x) => x.materia_id === q.materia_id).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                  </select>
                )}
                {q.topico_id && !q.assunto_confirmado && <button className={cx.botao} onClick={() => definirAssunto(q, q.topico_id)}>Confirmar assunto sugerido</button>}
              </div>
              {editando === q.id && <Editor q={q} materias={materias} topicos={topicos} onCancelar={() => setEditando(null)} onSalvo={() => { setEditando(null); void carregar() }} />}
            </li>
          )
        })}
      </ul>
      {paginas > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button className={cx.botao2} disabled={pagina <= 1} onClick={() => mudar('pagina', String(pagina - 1))}>Anterior</button>
          <span>Página {pagina} de {paginas}</span>
          <button className={cx.botao2} disabled={pagina >= paginas} onClick={() => mudar('pagina', String(pagina + 1))}>Próxima</button>
        </div>
      )}
    </div>
  )
}
