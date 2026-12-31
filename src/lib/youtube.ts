/** Player incorporado do YouTube (IFrame Player API) e leitura de playlists. Sem chave de API. */

export type EstadoPlayer = -1 | 0 | 1 | 2 | 3 | 5 // não iniciado, fim, tocando, pausado, carregando, na fila

export interface YTPlayer {
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): EstadoPlayer
  getVideoData(): { title?: string; video_id?: string }
  getPlaylist(): string[] | null
  seekTo(segundos: number, permitirBusca: boolean): void
  playVideo(): void
  destroy(): void
}

type Eventos = { onReady?: () => void; onStateChange?: (e: { data: EstadoPlayer }) => void; onError?: (e: { data: number }) => void }
type YTNamespace = {
  Player: new (el: HTMLElement, o: { width?: string | number; height?: string | number; videoId?: string; playerVars?: Record<string, string | number>; events?: Eventos }) => YTPlayer
}

declare global {
  interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void }
}

let carregando: Promise<YTNamespace> | null = null

/** Carrega o script oficial uma única vez (só nas páginas de aulas). */
export function carregarYT(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  carregando ??= new Promise((ok, falha) => {
    const anterior = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { anterior?.(); ok(window.YT!) }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => { carregando = null; falha(new Error('Não foi possível carregar o player do YouTube. Confira a conexão.')) }
    document.head.appendChild(s)
  })
  return carregando
}

/** Mensagem para os códigos de erro do player. */
export function mensagemErroPlayer(codigo: number): string {
  if (codigo === 100) return 'Este vídeo foi removido ou está privado.'
  if (codigo === 101 || codigo === 150) return 'O autor não permite exibir este vídeo fora do YouTube.'
  if (codigo === 2) return 'O endereço do vídeo é inválido.'
  return 'O YouTube não conseguiu tocar este vídeo.'
}

/** Lê os ids dos vídeos de uma playlist pública ou não listada, na ordem, com um player invisível. */
export async function lerVideosDaPlaylist(playlistId: string, limiteMs = 12000): Promise<string[]> {
  const YT = await carregarYT()
  const area = document.createElement('div')
  area.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden'
  const alvo = document.createElement('div')
  area.appendChild(alvo)
  document.body.appendChild(area)
  const ref: { player: YTPlayer | null } = { player: null }
  try {
    return await new Promise<string[]>((ok, falha) => {
      const fim = setTimeout(() => ok([]), limiteMs)
      const terminar = (ids: string[]) => { clearTimeout(fim); ok(ids) }
      ref.player = new YT.Player(alvo, {
        width: 1, height: 1,
        playerVars: { listType: 'playlist', list: playlistId, autoplay: 0 },
        events: {
          onReady: () => {
            const tentar = (n: number) => {
              const ids = ref.player?.getPlaylist?.()
              if (ids?.length) return terminar(ids)
              if (n > 0) setTimeout(() => tentar(n - 1), 400)
            }
            tentar(25)
          },
          onError: () => { clearTimeout(fim); falha(new Error('erro')) },
        },
      })
    })
  } finally {
    try { ref.player?.destroy() } catch { /* já destruído */ }
    area.remove()
  }
}

type Oembed = { title: string; author_name: string }

/** Título e canal pelo oEmbed público do YouTube (aceita CORS). `null` se falhar. */
export async function oembed(url: string): Promise<Oembed | null> {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`)
    return r.ok ? ((await r.json()) as Oembed) : null
  } catch {
    return null
  }
}

export const tituloDaPlaylist = async (id: string) => (await oembed(`https://www.youtube.com/playlist?list=${id}`))?.title ?? null

/** Títulos dos vídeos em lotes pequenos; os que falharem ficam `null`. */
export async function titulosDosVideos(ids: string[], lote = 6): Promise<(string | null)[]> {
  const out: (string | null)[] = []
  for (let i = 0; i < ids.length; i += lote) {
    out.push(...(await Promise.all(ids.slice(i, i + lote).map(async (v) => (await oembed(`https://www.youtube.com/watch?v=${v}`))?.title ?? null))))
  }
  return out
}
