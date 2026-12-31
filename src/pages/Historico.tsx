import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { lerTudo } from '../lib/paginar'
import { formatarMinutos } from '../lib/stats'
import { supabase } from '../lib/supabase'
import type { Materia, Sessao } from '../lib/tipos'
import { cx, Erro, formatarData, Titulo } from '../ui'

export default function Historico() {
  const [sessoes, setSessoes] = useState<Sessao[] | null>(null)
  const [materias, setMaterias] = useState<Materia[]>([])
  const [filtro, setFiltro] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  const carregar = () =>
    lerTudo<Sessao>((de, ate) => supabase.from('sessoes').select('*').order('data', { ascending: false }).order('created_at', { ascending: false }).range(de, ate)).then(setSessoes, (e) => setErro(e.message))
  useEffect(() => {
    void carregar()
    supabase.from('materias').select('id,nome').order('nome').then(({ data }) => setMaterias(data ?? []))
  }, [])

  const nome = (id: string) => materias.find((m) => m.id === id)?.nome ?? '—'
  const lista = (sessoes ?? []).filter((s) => !filtro || s.materia_id === filtro)

  async function excluir(s: Sessao) {
    if (!confirm(`Excluir a sessão de ${formatarData(s.data)} (${nome(s.materia_id)})?`)) return
    const { error } = await supabase.from('sessoes').delete().eq('id', s.id)
    setErro(error?.message ?? null)
    if (!error) void carregar()
  }

  return (
    <div>
      <Titulo>Histórico de estudo</Titulo>
      <p className="mb-3 text-sm text-slate-600">Só as sessões registradas à mão. As questões resolvidas na plataforma não aparecem aqui, mas contam no painel.</p>
      <div className="mb-3 flex gap-2">
        <select className={cx.campo + ' max-w-xs'} value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="">Todas as matérias</option>{materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select>
        <Link to="/registrar" className={cx.botao}>Registrar estudo</Link>
      </div>
      <Erro msg={erro} />
      {sessoes && lista.length === 0 && <p className="text-slate-600">Nenhuma sessão {filtro ? 'nessa matéria' : 'registrada'} ainda.</p>}
      {lista.length > 0 && (
        <table className="w-full overflow-hidden rounded-lg border bg-white text-sm">
          <thead className="bg-slate-100 text-left"><tr><th className="p-2">Data</th><th>Matéria</th><th>Tempo</th><th>Questões</th><th>Acertos</th><th>Observação</th><th /></tr></thead>
          <tbody>
            {lista.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-2">{formatarData(s.data)}</td><td>{nome(s.materia_id)}</td><td>{formatarMinutos(s.minutos)}</td><td>{s.questoes}</td><td>{s.acertos}</td><td className="max-w-xs truncate">{s.observacao}</td>
                <td className="space-x-3 whitespace-nowrap pr-2 text-right"><Link className="underline" to={`/registrar?editar=${s.id}`}>editar</Link><button className="text-red-600 underline" onClick={() => excluir(s)}>excluir</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
