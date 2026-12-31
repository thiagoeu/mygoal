import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { formatarTempo, progresso, proximaAula, situacao } from '../lib/aulas'
import { atualizarPlaylist, carregarAulas, type AulaCompleta, type Playlist as PlaylistT } from '../lib/playlists'
import { supabase } from '../lib/supabase'
import type { Materia } from '../lib/tipos'
import { cx, Erro, Rotulo } from '../ui'
import { Barra } from './Aulas'

export default function Playlist() {
  const { playlistId } = useParams()
  const nav = useNavigate()
  const [p, setP] = useState<PlaylistT | null>(null)
  const [aulas, setAulas] = useState<AulaCompleta[]>([])
  const [materias, setMaterias] = useState<Materia[]>([])
  const [titulo, setTitulo] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const carregar = useCallback(async () => {
    try {
      const d = await carregarAulas()
      const pl = d.playlists.find((x) => x.id === playlistId) ?? null
      setP(pl); setTitulo(pl?.titulo ?? ''); setAulas(d.aulas.filter((a) => a.playlist_id === playlistId))
      setMaterias((await supabase.from('materias').select('id,nome').order('nome')).data ?? [])
    } catch (e) { setErro((e as Error).message) }
  }, [playlistId])
  useEffect(() => { void carregar() }, [carregar])

  const exec = async (q: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await q; if (error) setErro(error.message); else { setErro(null); await carregar() } }

  if (!p) return erro ? <Erro msg={erro} /> : <p className="text-slate-500">Carregando…</p>
  const pr = progresso(aulas); const prox = proximaAula(aulas)
  const iniciada = aulas.some((a) => a.ultimo_acesso || a.concluida)

  async function excluir() {
    if (!confirm(`Excluir a playlist "${p!.titulo}"? ${aulas.length} aula(s) (${pr.concluidas} concluída(s)) serão apagadas, junto com o progresso.`)) return
    await exec(supabase.from('playlists').delete().eq('id', p!.id))
    nav('/aulas')
  }
  async function atualizar() {
    setOcupado(true); setMsg(null)
    try { const n = await atualizarPlaylist(p!, aulas); setMsg(n ? `${n} aula(s) nova(s) trazida(s).` : 'Nenhum vídeo novo na playlist.'); await carregar() }
    catch (e) { setErro((e as Error).message) } finally { setOcupado(false) }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm"><Link to="/aulas" className="text-indigo-700 underline">← Aulas</Link></p>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (titulo.trim()) void exec(supabase.from('playlists').update({ titulo: titulo.trim() }).eq('id', p.id)) }}>
        <input aria-label="Título da playlist" className={`${cx.campo} max-w-xl text-lg font-semibold`} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <button className={cx.botao2} disabled={!titulo.trim() || titulo.trim() === p.titulo}>Renomear</button>
      </form>
      <div className={`${cx.cartao} space-y-2`}>
        <p className="text-sm">{pr.concluidas} de {pr.total} aulas ({pr.percentual}%)</p>
        <Barra pct={pr.percentual} />
        <div className="flex flex-wrap items-center gap-2">
          {prox
            ? <Link className={cx.botao} to={`/aulas/${p.id}/${prox.id}`}>{iniciada ? 'Continuar' : 'Começar pela aula 1'}</Link>
            : <span className="text-green-700">Playlist concluída 🎉</span>}
          {p.materia_id && <Link className={cx.botao2} to="/resolver" state={{ materia: p.materia_id }}>Resolver questões desta matéria</Link>}
          <button className={cx.botao2} onClick={atualizar} disabled={ocupado}>{ocupado ? 'Lendo…' : 'Atualizar (vídeos novos)'}</button>
          <button className={cx.perigo} onClick={excluir}>Excluir playlist</button>
        </div>
        <div className="max-w-sm">
          <Rotulo texto="Matéria">
            <select className={cx.campo} value={p.materia_id ?? ''} onChange={(e) => void exec(supabase.from('playlists').update({ materia_id: e.target.value || null }).eq('id', p.id))}>
              <option value="">— sem matéria —</option>
              {materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </Rotulo>
          {!p.materia_id && <p className="mt-1 text-xs text-slate-500">Ligue a uma matéria para resolver questões a partir das aulas.</p>}
        </div>
        {msg && <p className="text-sm text-green-700">{msg}</p>}
        <Erro msg={erro} />
      </div>
      <ol className="divide-y rounded-lg border bg-white">
        {aulas.map((a) => {
          const s = situacao(a)
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
              <span className="w-8 text-right text-slate-500">{a.posicao}</span>
              <Link to={`/aulas/${p.id}/${a.id}`} className="min-w-0 flex-1 text-indigo-700 hover:underline">{a.titulo ?? `Aula ${a.posicao}`}</Link>
              <span className="text-xs text-slate-500">
                {s.tipo === 'concluida' && '✓ concluída'}
                {s.tipo === 'em_andamento' && `parou em ${formatarTempo(a.ponto_s)}${s.percentual !== null ? ` (${s.percentual}%)` : ''}`}
              </span>
              <button className="text-xs underline" onClick={() => void exec(supabase.from('aulas').update({ concluida: !a.concluida }).eq('id', a.id))}>
                {a.concluida ? 'desmarcar' : 'marcar concluída'}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
