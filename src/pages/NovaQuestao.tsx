import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { hashQuestao } from '../lib/hash'
import { useSessao } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Materia, Topico } from '../lib/tipos'
import { cx, Erro, Rotulo, Titulo } from '../ui'

const LETRAS = ['A', 'B', 'C', 'D', 'E']

/** Questões escritas por você ficam numa prova própria ("Questões próprias"), criada na primeira vez. */
async function provaPropria(uid: string): Promise<string> {
  const arquivo_hash = `manual:${uid}`
  const achada = await supabase.from('provas').select('id').eq('arquivo_hash', arquivo_hash).maybeSingle()
  if (achada.data) return achada.data.id
  const { data, error } = await supabase.from('provas').insert({ banca: 'própria', orgao: 'Autoral', cargo: 'Questões próprias', ano: new Date().getFullYear(), arquivo_hash }).select('id').single()
  if (error) throw new Error(error.message)
  return data.id
}

export default function NovaQuestao() {
  const { sessao } = useSessao()
  const [materias, setMaterias] = useState<Materia[]>([])
  const [topicos, setTopicos] = useState<Topico[]>([])
  const [f, setF] = useState({ tipo: 'multipla_escolha', texto: '', enunciado: '', gabarito: '', materia: '', topico: '' })
  const [alt, setAlt] = useState<Record<string, string>>({})
  const [erro, setErro] = useState<string | null>(null)
  const [feito, setFeito] = useState<number | null>(null)

  useEffect(() => {
    supabase.from('materias').select('id,nome').order('nome').then(({ data }) => setMaterias(data ?? []))
    supabase.from('topicos').select('id,materia_id,nome,concluido').then(({ data }) => setTopicos(data ?? []))
  }, [])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null); setFeito(null)
    const multipla = f.tipo === 'multipla_escolha'
    if (!f.materia) return setErro('Escolha a matéria.')
    if (!f.enunciado.trim()) return setErro('Escreva o enunciado.')
    if (multipla && LETRAS.some((l) => !alt[l]?.trim())) return setErro('Preencha as cinco alternativas.')
    if (!f.gabarito) return setErro('Escolha o gabarito.')
    try {
      const prova_id = await provaPropria(sessao!.user.id)
      const alternativas = multipla ? Object.fromEntries(LETRAS.map((l) => [l, alt[l].trim()])) : {}
      const hash = await hashQuestao(f.texto.trim(), f.enunciado.trim(), alternativas)
      const dup = await supabase.from('questoes').select('id').eq('hash', hash).maybeSingle()
      if (dup.data) return setErro('Você já tem uma questão idêntica no banco.')
      let texto_id: string | null = null
      if (f.texto.trim()) {
        const t = await supabase.from('textos').insert({ prova_id, conteudo: f.texto.trim() }).select('id').single()
        if (t.error) throw new Error(t.error.message)
        texto_id = t.data.id
      }
      const { data: ult } = await supabase.from('questoes').select('numero').eq('prova_id', prova_id).order('numero', { ascending: false }).limit(1)
      const numero = (ult?.[0]?.numero ?? 0) + 1
      const { error } = await supabase.from('questoes').insert({
        prova_id, numero, tipo: f.tipo, enunciado: f.enunciado.trim(), alternativas: multipla ? alternativas : null, gabarito: f.gabarito,
        materia_id: f.materia, topico_id: f.topico || null, assunto_confirmado: !!f.topico, texto_id, status: 'ok', hash,
      })
      if (error) throw new Error(error.message)
      setFeito(numero)
      setF({ ...f, enunciado: '', gabarito: '', texto: '' }); setAlt({}) // mantém tipo, matéria e assunto para cadastrar em sequência
    } catch (e) {
      setErro((e as Error).message)
    }
  }

  return (
    <div className="max-w-3xl">
      <Titulo>Nova questão</Titulo>
      <p className="mb-4 text-sm text-slate-600">A questão entra no banco como pronta para resolver (prova "Questões próprias") e já conta nas estatísticas quando você responder.</p>
      <form onSubmit={salvar} className="space-y-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Rotulo texto="Tipo"><select className={cx.campo} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value, gabarito: '' })}><option value="multipla_escolha">Múltipla escolha (A–E)</option><option value="certo_errado">Certo ou errado</option></select></Rotulo>
          <Rotulo texto="Matéria"><select className={cx.campo} value={f.materia} onChange={(e) => setF({ ...f, materia: e.target.value, topico: '' })}><option value="">Escolha…</option>{materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Rotulo>
          <Rotulo texto="Assunto (opcional)"><select className={cx.campo} value={f.topico} onChange={(e) => setF({ ...f, topico: e.target.value })}><option value="">Sem assunto</option>{topicos.filter((t) => t.materia_id === f.materia).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></Rotulo>
        </div>
        {materias.length === 0 && <p className="text-sm text-slate-600">Você ainda não tem matérias: <Link className="text-indigo-700 underline" to="/materias">crie uma</Link>.</p>}
        <Rotulo texto="Texto de apoio (opcional)"><textarea className={cx.campo} rows={3} value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} /></Rotulo>
        <Rotulo texto="Enunciado"><textarea className={cx.campo} rows={4} value={f.enunciado} onChange={(e) => setF({ ...f, enunciado: e.target.value })} /></Rotulo>
        {f.tipo === 'multipla_escolha' && LETRAS.map((l) => <Rotulo key={l} texto={`Alternativa ${l}`}><textarea className={cx.campo} rows={2} value={alt[l] ?? ''} onChange={(e) => setAlt({ ...alt, [l]: e.target.value })} /></Rotulo>)}
        <Rotulo texto="Gabarito"><select className={cx.campo + ' max-w-40'} value={f.gabarito} onChange={(e) => setF({ ...f, gabarito: e.target.value })}><option value="">Escolha…</option>{(f.tipo === 'certo_errado' ? ['C', 'E'] : LETRAS).map((l) => <option key={l}>{l}</option>)}</select></Rotulo>
        <Erro msg={erro} />
        {feito && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">Questão {feito} salva. Pode cadastrar a próxima, ou <Link className="underline" to="/questoes?banca=própria">ver suas questões</Link>.</p>}
        <button className={cx.botao}>Salvar questão</button>
      </form>
    </div>
  )
}
