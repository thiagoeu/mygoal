import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { extrairIdPlaylist, progresso, proximaAula } from '../lib/aulas'
import { cadastrarPlaylist, carregarAulas, ErroPlaylist, type AulaCompleta, type Playlist } from '../lib/playlists'
import { supabase } from '../lib/supabase'
import type { Materia } from '../lib/tipos'
import { cx, Erro, Rotulo, Titulo } from '../ui'

export function Barra({ pct }: { pct: number }) {
  return <div className="h-2 rounded bg-slate-200"><div className="h-2 rounded bg-indigo-500" style={{ width: `${pct}%` }} /></div>
}

export default function Aulas() {
  const [dados, setDados] = useState<{ playlists: Playlist[]; aulas: AulaCompleta[] } | null>(null)
  const [materias, setMaterias] = useState<Materia[]>([])
  const [link, setLink] = useState('')
  const [materia, setMateria] = useState('')
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    try {
      setDados(await carregarAulas())
      setMaterias((await supabase.from('materias').select('id,nome').order('nome')).data ?? [])
    } catch (e) { setErro((e as Error).message) }
  }, [])
  useEffect(() => { void carregar() }, [carregar])

  async function adicionar(e: React.FormEvent) {
    e.preventDefault(); setErro(null)
    const id = extrairIdPlaylist(link)
    if (!id) return setErro('Isso não parece o link de uma playlist. Use o endereço da playlist do YouTube (com "list=…").')
    setLendo(true)
    try {
      const r = await cadastrarPlaylist(id, { materiaId: materia || null, ordem: (dados?.playlists.length ?? 0) })
      if (!r.nova) setErro('Esta playlist já está na sua lista.')
      else setLink('')
      await carregar()
    }
    catch (x) { setErro(x instanceof ErroPlaylist ? x.message : (x as Error).message) }
    finally { setLendo(false) }
  }

  async function mover(i: number, d: -1 | 1) {
    const l = dados!.playlists; const j = i + d
    if (j < 0 || j >= l.length) return
    const nova = [...l]; [nova[i], nova[j]] = [nova[j], nova[i]]
    await Promise.all(nova.map((p, k) => (p.ordem !== k ? supabase.from('playlists').update({ ordem: k }).eq('id', p.id) : null)))
    await carregar()
  }

  if (!dados) return erro ? <Erro msg={erro} /> : <p className="text-slate-500">Carregando…</p>
  const nomeMateria = (id: string | null) => materias.find((m) => m.id === id)?.nome

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Titulo>Aulas</Titulo>
        <Link to="/trilhas" className={cx.botao2}>Ver trilhas prontas</Link>
      </div>
      {!dados.playlists.length && (
        <div className={cx.cartao}>
          <p>Você ainda não tem playlists. Comece por uma <Link to="/trilhas" className="text-indigo-700 underline">trilha pronta</Link> (Português, Matemática, Direito…) ou cole o link de uma playlist abaixo.</p>
        </div>
      )}
      <ul className="space-y-3">
        {dados.playlists.map((p, i) => {
          const aulas = dados.aulas.filter((a) => a.playlist_id === p.id)
          const pr = progresso(aulas); const prox = proximaAula(aulas)
          const iniciada = aulas.some((a) => a.ultimo_acesso || a.concluida)
          return (
            <li key={p.id} className={cx.cartao}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link to={`/aulas/${p.id}`} className="font-medium text-indigo-700 underline">{p.titulo}</Link>
                  <p className="text-xs text-slate-500">{nomeMateria(p.materia_id) ?? 'sem matéria'}</p>
                </div>
                <div className="flex gap-1">
                  <button className={cx.botao2} aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>▲</button>
                  <button className={cx.botao2} aria-label="Descer" disabled={i === dados.playlists.length - 1} onClick={() => mover(i, 1)}>▼</button>
                </div>
              </div>
              <p className="mt-2 text-sm">{pr.concluidas} de {pr.total} aulas ({pr.percentual}%)</p>
              <Barra pct={pr.percentual} />
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                {prox
                  ? <Link className={cx.botao} to={`/aulas/${p.id}/${prox.id}`}>{iniciada ? 'Continuar' : 'Começar pela aula 1'}</Link>
                  : <span className="text-green-700">Playlist concluída 🎉</span>}
                {prox && <span className="text-slate-600">aula {prox.posicao}{prox.titulo ? `: ${prox.titulo}` : ''}</span>}
              </div>
            </li>
          )
        })}
      </ul>
      <form onSubmit={adicionar} className={`${cx.cartao} space-y-3`}>
        <h2 className="font-medium">Adicionar playlist por link</h2>
        <Rotulo texto="Link da playlist do YouTube"><input className={cx.campo} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/playlist?list=…" /></Rotulo>
        <Rotulo texto="Matéria (opcional)">
          <select className={cx.campo} value={materia} onChange={(e) => setMateria(e.target.value)}>
            <option value="">— sem matéria —</option>
            {materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </Rotulo>
        <button className={cx.botao} disabled={lendo}>{lendo ? 'Lendo a playlist…' : 'Adicionar'}</button>
        <Erro msg={erro} />
      </form>
    </div>
  )
}
