import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { supabase } from '../lib/supabase'
import type { Materia } from '../lib/tipos'
import { cx, Erro, hojeLocal, Rotulo, Titulo } from '../ui'

export default function Registrar() {
  const [params] = useSearchParams()
  const editar = params.get('editar')
  const nav = useNavigate()
  const [materias, setMaterias] = useState<Materia[] | null>(null)
  const [f, setF] = useState({ materia_id: '', data: hojeLocal(), minutos: '', questoes: '', acertos: '', observacao: '' })
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    supabase.from('materias').select('id,nome').order('nome').then(({ data }) => setMaterias(data ?? []))
    if (editar)
      supabase.from('sessoes').select('*').eq('id', editar).single().then(({ data }) => {
        if (data) setF({ materia_id: data.materia_id, data: data.data, minutos: String(data.minutos), questoes: String(data.questoes), acertos: String(data.acertos), observacao: data.observacao ?? '' })
      })
  }, [editar])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const minutos = Number(f.minutos || 0), questoes = Number(f.questoes || 0), acertos = Number(f.acertos || 0)
    if (!f.materia_id) return setErro('Escolha a matéria.')
    if (![minutos, questoes, acertos].every((n) => Number.isInteger(n) && n >= 0)) return setErro('Use números inteiros, sem negativos.')
    if (minutos > 1440) return setErro('Os minutos não podem passar de 1440 (24 horas).')
    if (minutos === 0 && questoes === 0) return setErro('Informe os minutos estudados ou as questões resolvidas.')
    if (acertos > questoes) return setErro('Os acertos não podem ser mais que as questões resolvidas.')
    if (f.data > hojeLocal()) return setErro('A data não pode ser futura.')
    const linha = { materia_id: f.materia_id, data: f.data, minutos, questoes, acertos, observacao: f.observacao.trim() || null }
    const { error } = editar ? await supabase.from('sessoes').update(linha).eq('id', editar) : await supabase.from('sessoes').insert(linha)
    if (error) return setErro(error.message)
    nav('/historico')
  }

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  if (materias?.length === 0)
    return <div><Titulo>Registrar estudo</Titulo><p>Antes de registrar, <Link className="text-indigo-700 underline" to="/materias">crie a primeira matéria</Link>.</p></div>

  return (
    <div className="max-w-xl">
      <Titulo>{editar ? 'Editar sessão' : 'Registrar estudo'}</Titulo>
      <p className="mb-4 rounded-md bg-indigo-50 px-3 py-2 text-sm text-indigo-900">As questões que você resolve em <Link className="underline" to="/resolver">Resolver</Link> já entram nas estatísticas sozinhas. Registre aqui o tempo estudado e as questões resolvidas fora da plataforma.</p>
      <form onSubmit={salvar} className="space-y-3">
        <Rotulo texto="Matéria"><select className={cx.campo} value={f.materia_id} onChange={set('materia_id')}><option value="">Escolha…</option>{materias?.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Rotulo>
        <Rotulo texto="Data"><input type="date" className={cx.campo} value={f.data} max={hojeLocal()} onChange={set('data')} required /></Rotulo>
        <div className="grid grid-cols-3 gap-3">
          <Rotulo texto="Minutos"><input type="number" min={0} max={1440} className={cx.campo} value={f.minutos} onChange={set('minutos')} /></Rotulo>
          <Rotulo texto="Questões feitas"><input type="number" min={0} className={cx.campo} value={f.questoes} onChange={set('questoes')} /></Rotulo>
          <Rotulo texto="Acertos"><input type="number" min={0} className={cx.campo} value={f.acertos} onChange={set('acertos')} /></Rotulo>
        </div>
        <Rotulo texto="Observação (opcional)"><textarea className={cx.campo} rows={2} value={f.observacao} onChange={set('observacao')} /></Rotulo>
        <Erro msg={erro} />
        <button className={cx.botao}>Salvar</button>
      </form>
    </div>
  )
}
