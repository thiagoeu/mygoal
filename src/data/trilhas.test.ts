import { describe, expect, it } from 'vitest'
import { aoAdicionar, TRILHAS } from './trilhas'
import { extrairIdPlaylist } from '../lib/aulas'

const todas = TRILHAS.flatMap((t) => t.playlists)

describe('catálogo de trilhas', () => {
  it('não repete playlist nem trilha', () => {
    expect(new Set(todas.map((p) => p.youtubeId)).size).toBe(todas.length)
    expect(new Set(TRILHAS.map((t) => t.id)).size).toBe(TRILHAS.length)
  })
  it('todo id tem o formato de playlist e tamanho completo', () => {
    for (const p of todas) {
      expect(extrairIdPlaylist(p.youtubeId), p.titulo).toBe(p.youtubeId)
      expect(p.youtubeId.length, p.titulo).toBeGreaterThanOrEqual(24) // ids truncados têm menos
    }
  })
  it('todo item tem motivo, fonte e professor, e toda trilha tem uma principal', () => {
    for (const p of todas) {
      expect(p.motivo.length, p.titulo).toBeGreaterThan(20)
      expect(p.fontes.length, p.titulo).toBeGreaterThan(0)
      expect(p.professor, p.titulo).toBeTruthy()
      expect(p.aulas, p.titulo).toBeGreaterThan(0)
    }
    for (const t of TRILHAS) expect(t.playlists.filter((p) => p.papel === 'principal').length, t.nome).toBe(1)
  })
  it('só principal e complemento entram ao adicionar, e a principal vem primeiro', () => {
    for (const t of TRILHAS) {
      const entram = aoAdicionar(t)
      expect(entram[0].papel).toBe('principal')
      expect(entram.every((p) => p.papel !== 'alternativa')).toBe(true)
    }
  })
})
