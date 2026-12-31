import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PlayerYT } from '../components/PlayerYT'
import { deveConcluir, formatarTempo, pontoInicial } from '../lib/aulas'
import { carregarAulas, type AulaCompleta, type Playlist } from '../lib/playlists'
import { supabase } from '../lib/supabase'
import { mensagemErroPlayer, type EstadoPlayer, type YTPlayer } from '../lib/youtube'
import { cx, Erro } from '../ui'

const INTERVALO_MS = 10_000

export default function Aula() {
  const { playlistId, aulaId } = useParams()
  const nav = useNavigate()
  const [dados, setDados] = useState<{ playlist: Playlist; aulas: AulaCompleta[]; aulaId: string } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [erroPlayer, setErroPlayer] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [inicio, setInicio] = useState<number | null>(null)
  const [concluida, setConcluida] = useState(false)
  const [salvoEm, setSalvoEm] = useState<number | null>(null)
  const player = useRef<YTPlayer | null>(null)
  const ultimo = useRef<{ ponto: number; duracao: number }>({ ponto: -1, duracao: 0 })
  const concluidaRef = useRef(false)
  const aulaRef = useRef<AulaCompleta | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    let vivo = true
    setInicio(null); setErroPlayer(null); setAviso(null); player.current = null
    carregarAulas().then(({ playlists, aulas }) => {
      if (!vivo) return
      const playlist = playlists.find((p) => p.id === playlistId)
      const doPl = aulas.filter((a) => a.playlist_id === playlistId)
      const aula = doPl.find((a) => a.id === aulaId)
      if (!playlist || !aula) return setErro('Aula não encontrada.')
      aulaRef.current = aula
      ultimo.current = { ponto: aula.ponto_s, duracao: aula.duracao_s ?? 0 }
      concluidaRef.current = aula.concluida
      setConcluida(aula.concluida)
      setDados({ playlist, aulas: doPl, aulaId: aula.id })
      setInicio(pontoInicial(aula))
    }).catch((e: Error) => vivo && setErro(e.message))
    return () => { vivo = false }
  }, [playlistId, aulaId])

  /** Grava o ponto atual. Só escreve se algo mudou; em falha avisa e tenta de novo no próximo ciclo. */
  const salvar = useCallback(async (p: YTPlayer | null = player.current, fim = false) => {
    const aula = aulaRef.current
    if (!p || !aula) return
    const idVideo = p.getVideoData?.().video_id
    if (idVideo && idVideo !== aula.video_id) return // player de outra aula: não grava por cima
    const dur = Math.round(p.getDuration() || 0)
    const ponto = fim && dur ? dur : Math.floor(p.getCurrentTime() || 0)
    const concluir = !concluidaRef.current && (fim || deveConcluir(ponto, dur || ultimo.current.duracao))
    if (ponto === ultimo.current.ponto && !concluir && dur === ultimo.current.duracao) return
    const campos: Record<string, unknown> = { ponto_s: ponto, ultimo_acesso: new Date().toISOString() }
    if (dur > 0) campos.duracao_s = dur
    if (concluir) campos.concluida = true
    const { error } = await supabase.from('aulas').update(campos).eq('id', aula.id)
    if (error) { setAviso('O progresso desta aula não foi salvo. Vou tentar de novo.'); return }
    setAviso(null)
    ultimo.current = { ponto, duracao: dur || ultimo.current.duracao }
    setSalvoEm(ponto)
    if (concluir) { concluidaRef.current = true; setConcluida(true) }
  }, [])

  const parar = () => { if (timer.current) clearInterval(timer.current); timer.current = null }
  const aoEstado = (estado: EstadoPlayer, p: YTPlayer) => {
    if (estado === 1) { parar(); timer.current = setInterval(() => void salvar(p), INTERVALO_MS) } // tocando
    else if (estado === 3) return // carregando: mantém o ciclo, para que a rede que volta seja notada
    else {
      parar()
      if (estado === 2) void salvar(p) // pausou
      if (estado === 0) void salvar(p, true) // terminou
    }
  }
  useEffect(() => {
    const sai = () => { if (document.visibilityState === 'hidden') void salvar() }
    const fecha = () => void salvar()
    document.addEventListener('visibilitychange', sai)
    window.addEventListener('pagehide', fecha)
    window.addEventListener('online', fecha)
    return () => { document.removeEventListener('visibilitychange', sai); window.removeEventListener('pagehide', fecha); window.removeEventListener('online', fecha); parar() }
  }, [salvar])

  const aoPronto = (p: YTPlayer) => {
    player.current = p
    const aula = aulaRef.current
    const titulo = p.getVideoData().title
    if (aula && !aula.titulo && titulo) void supabase.from('aulas').update({ titulo }).eq('id', aula.id)
  }

  async function alternarConclusao() {
    const aula = aulaRef.current
    if (!aula) return
    const novo = !concluidaRef.current
    const { error } = await supabase.from('aulas').update({ concluida: novo }).eq('id', aula.id)
    if (error) return setErro(error.message)
    concluidaRef.current = novo
    setConcluida(novo)
  }
  const recomecar = () => { player.current?.seekTo(0, true); player.current?.playVideo() }

  if (erro) return <div className="space-y-3"><Erro msg={erro} /><Link to="/aulas" className="text-indigo-700 underline">Voltar às aulas</Link></div>
  if (!dados || dados.aulaId !== aulaId || inicio === null) return <p className="text-slate-500">Carregando…</p>
  const { playlist, aulas } = dados
  const i = aulas.findIndex((a) => a.id === aulaId)
  const aula = aulas[i]
  const ant = aulas[i - 1], prox = aulas[i + 1]
  const ir = (a?: AulaCompleta) => a && nav(`/aulas/${playlist.id}/${a.id}`)

  return (
    <div className="space-y-3">
      <p className="text-sm"><Link to={`/aulas/${playlist.id}`} className="text-indigo-700 underline">← {playlist.titulo}</Link> · aula {aula.posicao} de {aulas.length}</p>
      <h1 className="text-xl font-semibold">{aula.titulo ?? `Aula ${aula.posicao}`}</h1>
      {erroPlayer ? (
        <div className={cx.cartao}>
          <Erro msg={erroPlayer} />
          <p className="mt-2 text-sm"><a className="text-indigo-700 underline" href={`https://www.youtube.com/watch?v=${aula.video_id}`} target="_blank" rel="noreferrer">Abrir no YouTube</a>
            {' · '}você pode marcar a aula como concluída aqui mesmo e seguir para a próxima.</p>
        </div>
      ) : (
        <PlayerYT
          key={aula.id} videoId={aula.video_id} inicio={inicio}
          aoPronto={aoPronto} aoEstado={aoEstado} aoSair={(p) => void salvar(p)}
          aoErro={(e) => setErroPlayer(typeof e === 'number' ? mensagemErroPlayer(e) : e)}
        />
      )}
      {aviso && <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{aviso}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button className={cx.botao2} disabled={!ant} onClick={() => ir(ant)}>← Anterior</button>
        <button className={cx.botao2} disabled={!prox} onClick={() => ir(prox)}>Próxima →</button>
        <button className={cx.botao2} onClick={recomecar} disabled={!!erroPlayer}>Recomeçar do início</button>
        <button className={concluida ? cx.botao2 : cx.botao} onClick={alternarConclusao}>{concluida ? '✓ Concluída (desmarcar)' : 'Marcar como concluída'}</button>
        {playlist.materia_id
          ? <Link className={cx.botao2} to="/resolver" state={{ materia: playlist.materia_id }}>Resolver questões desta matéria</Link>
          : <Link className="text-sm text-indigo-700 underline" to={`/aulas/${playlist.id}`}>Ligue a playlist a uma matéria para resolver questões</Link>}
      </div>
      <p className="text-xs text-slate-500">
        {inicio > 0 ? `Começou do ponto salvo (${formatarTempo(inicio)}). ` : ''}
        O ponto é salvo sozinho{salvoEm !== null ? ` (último: ${formatarTempo(salvoEm)})` : ''}.
      </p>
    </div>
  )
}
