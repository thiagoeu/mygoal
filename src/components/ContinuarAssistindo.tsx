import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { formatarTempo, proximaAula } from '../lib/aulas'
import { carregarAulas, type AulaCompleta, type Playlist } from '../lib/playlists'
import { cx } from '../ui'

/** Cartão do painel: a última aula aberta e ainda não concluída, com o ponto em que o usuário parou. */
export function ContinuarAssistindo() {
  const [d, setD] = useState<{ aula: AulaCompleta; playlist: Playlist } | null>(null)
  useEffect(() => {
    carregarAulas().then(({ playlists, aulas }) => {
      const aula = proximaAula(aulas)
      const playlist = aula && playlists.find((p) => p.id === aula.playlist_id)
      if (aula?.ultimo_acesso && playlist) setD({ aula, playlist })
    }).catch(() => { /* o painel não depende das aulas */ })
  }, [])
  if (!d) return null
  return (
    <div className={`${cx.cartao} mb-4 flex flex-wrap items-center justify-between gap-3`}>
      <div>
        <p className="text-xs uppercase text-slate-500">Continuar assistindo</p>
        <p className="font-medium">{d.playlist.titulo}</p>
        <p className="text-sm text-slate-600">Aula {d.aula.posicao}{d.aula.titulo ? `: ${d.aula.titulo}` : ''} · parou em {formatarTempo(d.aula.ponto_s)}</p>
      </div>
      <Link className={cx.botao} to={`/aulas/${d.playlist.id}/${d.aula.id}`}>Continuar</Link>
    </div>
  )
}
