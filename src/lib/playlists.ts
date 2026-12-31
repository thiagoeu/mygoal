import { supabase } from './supabase'
import { lerVideosDaPlaylist, titulosDosVideos, tituloDaPlaylist } from './youtube'
import type { Aula } from './aulas'

export type Playlist = {
  id: string; youtube_id: string; titulo: string; materia_id: string | null; trilha: string | null; ordem: number
}
export type AulaCompleta = Aula & { playlist_id: string; video_id: string; titulo: string | null }

/** Todas as playlists e aulas do usuário (poucas colunas, páginas de 1000). */
export async function carregarAulas(): Promise<{ playlists: Playlist[]; aulas: AulaCompleta[] }> {
  const pl = await supabase.from('playlists').select('id,youtube_id,titulo,materia_id,trilha,ordem').order('ordem').order('created_at')
  if (pl.error) throw new Error(pl.error.message)
  const aulas: AulaCompleta[] = []
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from('aulas').select('id,playlist_id,video_id,titulo,posicao,ponto_s,duracao_s,concluida,ultimo_acesso')
      .order('playlist_id').order('posicao').range(de, de + 999)
    if (error) throw new Error(error.message)
    aulas.push(...(data as AulaCompleta[]))
    if (data.length < 1000) break
  }
  return { playlists: pl.data as Playlist[], aulas }
}

export class ErroPlaylist extends Error {}

export type Opcoes = { materiaId?: string | null; trilha?: string | null; ordem?: number; titulo?: string }

/** Cadastra uma playlist (ou reaproveita a que o usuário já tem) lendo os vídeos pelo player oficial. */
export async function cadastrarPlaylist(youtubeId: string, o: Opcoes = {}): Promise<{ id: string; nova: boolean }> {
  const ja = await supabase.from('playlists').select('id,materia_id,trilha').eq('youtube_id', youtubeId).maybeSingle()
  if (ja.error) throw new ErroPlaylist(ja.error.message)
  if (ja.data) {
    const ajuste: Record<string, unknown> = {}
    if (o.trilha && !ja.data.trilha) ajuste.trilha = o.trilha
    if (o.ordem !== undefined && o.trilha) ajuste.ordem = o.ordem
    if (o.materiaId && !ja.data.materia_id) ajuste.materia_id = o.materiaId
    if (Object.keys(ajuste).length) await supabase.from('playlists').update(ajuste).eq('id', ja.data.id)
    return { id: ja.data.id, nova: false }
  }
  let videos: string[]
  try {
    videos = await lerVideosDaPlaylist(youtubeId)
  } catch {
    videos = []
  }
  if (!videos.length)
    throw new ErroPlaylist('Não consegui ler esta playlist. Confira se ela é pública ou não listada (playlists privadas não funcionam) e se o link está certo.')
  const titulo = o.titulo ?? (await tituloDaPlaylist(youtubeId)) ?? 'Playlist do YouTube'
  const ins = await supabase.from('playlists').insert({ youtube_id: youtubeId, titulo, materia_id: o.materiaId ?? null, trilha: o.trilha ?? null, ordem: o.ordem ?? 0 }).select('id').single()
  if (ins.error) throw new ErroPlaylist(ins.error.code === '23505' ? 'Esta playlist já está na sua lista.' : ins.error.message)
  const unicos = [...new Set(videos)]
  const titulos = await titulosDosVideos(unicos)
  const linhas = unicos.map((v, i) => ({ playlist_id: ins.data.id, video_id: v, titulo: titulos[i], posicao: i + 1 }))
  for (let i = 0; i < linhas.length; i += 200) {
    const r = await supabase.from('aulas').insert(linhas.slice(i, i + 200))
    if (r.error) { await supabase.from('playlists').delete().eq('id', ins.data.id); throw new ErroPlaylist(r.error.message) }
  }
  return { id: ins.data.id, nova: true }
}

/** Traz vídeos novos de uma playlist já cadastrada, sem mexer no progresso nem apagar aulas. Devolve quantas entraram. */
export async function atualizarPlaylist(p: Playlist, existentes: AulaCompleta[]): Promise<number> {
  const videos = await lerVideosDaPlaylist(p.youtube_id)
  if (!videos.length) throw new ErroPlaylist('Não consegui ler a playlist agora. Tente de novo em instantes.')
  const tem = new Set(existentes.map((a) => a.video_id))
  const novos = [...new Set(videos)].filter((v) => !tem.has(v))
  if (!novos.length) return 0
  const titulos = await titulosDosVideos(novos)
  const base = Math.max(0, ...existentes.map((a) => a.posicao))
  const r = await supabase.from('aulas').insert(novos.map((v, i) => ({ playlist_id: p.id, video_id: v, titulo: titulos[i], posicao: base + i + 1 })))
  if (r.error) throw new ErroPlaylist(r.error.message)
  return novos.length
}

/** Acha a matéria pelo nome (sem diferenciar maiúsculas) ou cria. */
export async function materiaPorNome(nome: string): Promise<string> {
  const { data } = await supabase.from('materias').select('id,nome')
  const achada = data?.find((m) => m.nome.trim().toLowerCase() === nome.trim().toLowerCase())
  if (achada) return achada.id
  const ins = await supabase.from('materias').insert({ nome }).select('id').single()
  if (ins.error) throw new Error(ins.error.message)
  return ins.data.id
}
