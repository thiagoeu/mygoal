/** Regras puras das videoaulas: link da playlist, progresso e "continuar". Sem rede e sem banco. */

export type Aula = {
  id: string
  posicao: number
  ponto_s: number
  duracao_s: number | null
  concluida: boolean
  ultimo_acesso: string | null
}

const ID_PLAYLIST = /^[A-Za-z0-9_-]{10,64}$/

/** Aceita o link da playlist, o link de um vídeo com `list=` ou o id puro. Devolve `null` se não achar. */
export function extrairIdPlaylist(texto: string): string | null {
  const t = texto.trim()
  if (!t) return null
  if (/^https?:\/\//i.test(t) || /^(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(t)) {
    try {
      const url = new URL(/^https?:/i.test(t) ? t : `https://${t}`)
      if (!/(^|\.)(youtube\.com|youtu\.be)$/i.test(url.hostname)) return null
      const id = url.searchParams.get('list')
      return id && ID_PLAYLIST.test(id) ? id : null
    } catch {
      return null
    }
  }
  return ID_PLAYLIST.test(t) && /^(PL|UU|OL|FL|RD|LL)/.test(t) ? t : null
}

const porPosicao = (a: Aula[]) => [...a].sort((x, y) => x.posicao - y.posicao)

/** A aula para "continuar": a última aberta que não foi concluída; senão a primeira não concluída; senão nada. */
export function proximaAula<T extends Aula>(aulas: T[]): T | null {
  const pendentes = porPosicao(aulas).filter((a) => !a.concluida) as T[]
  const abertas = pendentes.filter((a) => a.ultimo_acesso)
  if (abertas.length) return abertas.reduce((m, a) => (a.ultimo_acesso! > m.ultimo_acesso! ? a : m))
  return pendentes[0] ?? null
}

/** Quantas concluídas do total, com o percentual arredondado para baixo. */
export function progresso(aulas: Pick<Aula, 'concluida'>[]) {
  const concluidas = aulas.filter((a) => a.concluida).length
  const total = aulas.length
  return { concluidas, total, percentual: total ? Math.floor((concluidas / total) * 100) : 0 }
}

/** Chegou perto do fim (a partir de 90%) de uma aula de duração conhecida. */
export function deveConcluir(ponto: number, duracao: number | null): boolean {
  return !!duracao && duracao > 0 && ponto / duracao >= 0.9
}

export type Situacao = { tipo: 'nao_iniciada' } | { tipo: 'em_andamento'; percentual: number | null } | { tipo: 'concluida' }

export function situacao(a: Pick<Aula, 'concluida' | 'ponto_s' | 'duracao_s' | 'ultimo_acesso'>): Situacao {
  if (a.concluida) return { tipo: 'concluida' }
  if (a.ponto_s <= 0 && !a.ultimo_acesso) return { tipo: 'nao_iniciada' }
  const percentual = a.duracao_s ? Math.min(99, Math.floor((a.ponto_s / a.duracao_s) * 100)) : null
  return { tipo: 'em_andamento', percentual }
}

/** Segundo em que a aula deve começar: o ponto salvo, ou o início se a aula já estava no fim. */
export function pontoInicial(a: Pick<Aula, 'ponto_s' | 'duracao_s'>): number {
  if (a.duracao_s && a.ponto_s >= a.duracao_s - 5) return 0
  return Math.max(0, Math.floor(a.ponto_s))
}

/** 83 -> "1:23", 3725 -> "1:02:05". */
export function formatarTempo(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return `${h ? `${h}:` : ''}${mm}:${String(r).padStart(2, '0')}`
}

/** Próxima aula de uma trilha: dentro da primeira playlist (na ordem da trilha) que ainda tem aula pendente. */
export function proximaDaTrilha<T extends Aula>(playlists: T[][]): { playlist: number; aula: T } | null {
  for (let i = 0; i < playlists.length; i++) {
    const aula = proximaAula(playlists[i])
    if (aula) return { playlist: i, aula }
  }
  return null
}
