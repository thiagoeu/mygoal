import { useEffect, useRef } from 'react'
import { carregarYT, type EstadoPlayer, type YTPlayer } from '../lib/youtube'

type Props = {
  videoId: string
  /** Segundo em que o vídeo começa. Só vale na criação do player. */
  inicio: number
  aoPronto: (p: YTPlayer) => void
  aoEstado: (estado: EstadoPlayer, p: YTPlayer) => void
  aoErro: (mensagem: string | number) => void
  /** Chamado logo antes de o player ser destruído (para gravar o último ponto). */
  aoSair: (p: YTPlayer) => void
}

/** Player oficial incorporado. Recria só se o vídeo mudar. */
export function PlayerYT({ videoId, inicio, aoPronto, aoEstado, aoErro, aoSair }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const cb = useRef({ aoPronto, aoEstado, aoErro, aoSair })
  cb.current = { aoPronto, aoEstado, aoErro, aoSair }

  useEffect(() => {
    let cancelado = false
    let player: YTPlayer | null = null
    const el = document.createElement('div')
    area.current?.appendChild(el)
    carregarYT().then((YT) => {
      if (cancelado) return
      player = new YT.Player(el, {
        width: '100%', height: '100%', videoId,
        playerVars: { start: Math.max(0, Math.floor(inicio)), rel: 0, playsinline: 1, autoplay: 0 },
        events: {
          onReady: () => player && cb.current.aoPronto(player),
          onStateChange: (e) => player && cb.current.aoEstado(e.data, player),
          onError: (e) => cb.current.aoErro(e.data),
        },
      })
    }).catch((e: Error) => cb.current.aoErro(e.message))
    return () => {
      cancelado = true
      if (player) { try { cb.current.aoSair(player) } catch { /* player ainda não estava pronto */ } try { player.destroy() } catch { /* já destruído */ } }
      el.remove()
    }
  }, [videoId, inicio])

  return <div ref={area} className="aspect-video w-full overflow-hidden rounded-lg bg-black [&>iframe]:h-full [&>iframe]:w-full" />
}
