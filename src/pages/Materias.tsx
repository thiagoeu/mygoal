import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import type { Materia, Topico } from '../lib/tipos'
import { cx, Erro, Titulo } from '../ui'

const msg = (e: { message: string; code?: string }) => (e.code === '23505' ? 'Já existe uma matéria com esse nome.' : e.message)

async function contar(tabela: string, coluna: string, id: string) {
  const { count } = await supabase.from(tabela).select('id', { count: 'exact', head: true }).eq(coluna, id)
  return count ?? 0
}

function Topicos({ materia, topicos, recarregar }: { materia: Materia; topicos: Topico[]; recarregar: () => void }) {
  const [novo, setNovo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const exec = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await p
    setErro(error?.message ?? null)
    if (!error) recarregar()
  }
  return (
    <div className="mt-3 border-t pt-3">
      <ul className="space-y-1">
        {topicos.map((t) => (
          <li key={t.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={t.concluido} aria-label={`Concluído: ${t.nome}`} onChange={() => exec(supabase.from('topicos').update({ concluido: !t.concluido }).eq('id', t.id))} />
            <span className={t.concluido ? 'text-slate-400 line-through' : ''}>{t.nome}</span>
            <button className="ml-auto text-xs text-slate-500 underline" onClick={() => { const n = prompt('Novo nome do tópico', t.nome)?.trim(); if (n) exec(supabase.from('topicos').update({ nome: n }).eq('id', t.id)) }}>renomear</button>
            <button className="text-xs text-red-600 underline" onClick={async () => {
              const q = await contar('questoes', 'topico_id', t.id)
              if (confirm(`Excluir o tópico "${t.nome}"?${q ? ` ${q} questão(ões) ligada(s) a ele ficarão "sem assunto".` : ''}`)) exec(supabase.from('topicos').delete().eq('id', t.id))
            }}>excluir</button>
          </li>
        ))}
      </ul>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = novo.trim(); if (n) { exec(supabase.from('topicos').insert({ materia_id: materia.id, nome: n })); setNovo('') } }}>
        <input className={cx.campo} placeholder="Novo tópico do edital" value={novo} onChange={(e) => setNovo(e.target.value)} />
        <button className={cx.botao2}>Adicionar</button>
      </form>
      <Erro msg={erro} />
    </div>
  )
}

export default function Materias() {
  const [materias, setMaterias] = useState<Materia[] | null>(null)
  const [topicos, setTopicos] = useState<Topico[]>([])
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aberta, setAberta] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const [m, t] = await Promise.all([
      supabase.from('materias').select('id,nome').order('nome'),
      supabase.from('topicos').select('id,materia_id,nome,concluido').order('created_at'),
    ])
    setMaterias(m.data ?? [])
    setTopicos(t.data ?? [])
  }, [])
  useEffect(() => { void carregar() }, [carregar])

  async function criar(e: FormEvent) {
    e.preventDefault()
    if (!nome.trim()) return setErro('Informe o nome da matéria.')
    const { error } = await supabase.from('materias').insert({ nome: nome.trim() })
    setErro(error ? msg(error) : null)
    if (!error) { setNome(''); void carregar() }
  }

  async function renomear(m: Materia) {
    const n = prompt('Novo nome da matéria', m.nome)?.trim()
    if (!n || n === m.nome) return
    const { error } = await supabase.from('materias').update({ nome: n }).eq('id', m.id)
    setErro(error ? msg(error) : null)
    if (!error) void carregar()
  }

  async function excluir(m: Materia) {
    const [s, t, q] = await Promise.all([contar('sessoes', 'materia_id', m.id), contar('topicos', 'materia_id', m.id), contar('questoes', 'materia_id', m.id)])
    const { count: r } = await supabase.from('respostas').select('id, questoes!inner(materia_id)', { count: 'exact', head: true }).eq('questoes.materia_id', m.id)
    const texto = `Excluir "${m.nome}" apaga também ${s} sessão(ões), ${t} tópico(s), ${q} questão(ões) e ${r ?? 0} resposta(s). Isso não pode ser desfeito. Continuar?`
    if (!confirm(texto)) return
    const { error } = await supabase.from('materias').delete().eq('id', m.id)
    setErro(error?.message ?? null)
    if (!error) void carregar()
  }

  return (
    <div className="max-w-3xl">
      <Titulo>Matérias</Titulo>
      <form onSubmit={criar} className="mb-4 flex gap-2">
        <input className={cx.campo} placeholder="Nome da matéria (ex.: Direito Constitucional)" value={nome} onChange={(e) => setNome(e.target.value)} />
        <button className={cx.botao}>Criar</button>
      </form>
      <Erro msg={erro} />
      {materias?.length === 0 && <p className="text-slate-600">Nenhuma matéria ainda. Crie a primeira acima, ou importe uma prova com o importador (as matérias vêm junto).</p>}
      <ul className="mt-3 space-y-3">
        {materias?.map((m) => {
          const ts = topicos.filter((t) => t.materia_id === m.id)
          const feitos = ts.filter((t) => t.concluido).length
          return (
            <li key={m.id} className={cx.cartao}>
              <div className="flex flex-wrap items-center gap-3">
                <button className="font-medium" onClick={() => setAberta(aberta === m.id ? null : m.id)}>{aberta === m.id ? '▾' : '▸'} {m.nome}</button>
                <span className="text-sm text-slate-500">{ts.length ? `${feitos} de ${ts.length} (${Math.round((feitos / ts.length) * 100)}%)` : 'sem tópicos'}</span>
                <button className="ml-auto text-sm underline" onClick={() => renomear(m)}>Renomear</button>
                <button className="text-sm text-red-600 underline" onClick={() => excluir(m)}>Excluir</button>
              </div>
              {aberta === m.id && <Topicos materia={m} topicos={ts} recarregar={carregar} />}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
