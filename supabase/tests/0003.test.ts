import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { A, B, como, criarBanco, limpar } from './helpers'

let db: PGlite

beforeAll(async () => {
  db = await criarBanco('0001_init.sql', '0002_questoes.sql', '0003_aulas.sql')
})
afterAll(() => db.close())
beforeEach(() => limpar(db))

const id = async (sql: string, params: unknown[] = []) => (await db.query<{ id: string }>(sql, params)).rows[0].id
const materia = (nome = 'Português') => id('insert into materias (nome) values ($1) returning id', [nome])
const playlist = (c: { yt?: string; materia?: string | null } = {}) =>
  id("insert into playlists (youtube_id, titulo, materia_id) values ($1, 'Playlist', $2) returning id", [c.yt ?? 'PL1', c.materia ?? null])
const aula = (p: string, posicao: number, video = `v${posicao}`) =>
  id('insert into aulas (playlist_id, video_id, posicao) values ($1, $2, $3) returning id', [p, video, posicao])

describe('0003 playlists e aulas', () => {
  // os inserts de teste rodam como superusuário: user_id vem do default auth.uid(), então fixamos o usuário A
  beforeEach(async () => {
    await db.exec(`select set_config('request.jwt.claim.sub', '${A}', false)`)
  })

  it('recusa playlist repetida e aceita a mesma em outro usuário', async () => {
    await playlist({ yt: 'PLx' })
    await expect(playlist({ yt: 'PLx' })).rejects.toThrow(/duplicate key/i)
    await db.exec(`select set_config('request.jwt.claim.sub', '${B}', false)`)
    await expect(playlist({ yt: 'PLx' })).resolves.toBeTruthy()
  })

  it('recusa vídeo repetido na mesma playlist e ponto negativo', async () => {
    const p = await playlist()
    await aula(p, 1, 'abc')
    await expect(aula(p, 2, 'abc')).rejects.toThrow(/duplicate key/i)
    const a = await aula(p, 3)
    await expect(db.query('update aulas set ponto_s = -1 where id = $1', [a])).rejects.toThrow(/check constraint/i)
  })

  it('a aula nasce não iniciada e guarda o ponto', async () => {
    const a = await aula(await playlist(), 1)
    const antes = (await db.query<{ ponto_s: number; concluida: boolean; ultimo_acesso: string | null }>('select * from aulas where id = $1', [a])).rows[0]
    expect(antes).toMatchObject({ ponto_s: 0, concluida: false, ultimo_acesso: null })
    await db.query('update aulas set ponto_s = 1390, ultimo_acesso = now() where id = $1', [a])
    expect((await db.query<{ ponto_s: number }>('select ponto_s from aulas where id = $1', [a])).rows[0].ponto_s).toBe(1390)
  })

  it('excluir a matéria mantém a playlist, sem matéria', async () => {
    const m = await materia()
    const p = await playlist({ materia: m })
    await db.query('delete from materias where id = $1', [m])
    const r = await db.query<{ materia_id: string | null; user_id: string }>('select materia_id, user_id from playlists where id = $1', [p])
    expect(r.rows[0]).toEqual({ materia_id: null, user_id: A })
  })

  it('excluir a playlist apaga as aulas', async () => {
    const p = await playlist()
    await aula(p, 1)
    await aula(p, 2)
    await db.query('delete from playlists where id = $1', [p])
    expect((await db.query<{ n: number }>('select count(*)::int n from aulas')).rows[0].n).toBe(0)
  })

  it('não liga a playlist à matéria de outro usuário', async () => {
    const mDoA = await materia()
    await db.exec(`select set_config('request.jwt.claim.sub', '${B}', false)`)
    await expect(playlist({ materia: mDoA })).rejects.toThrow(/foreign key/i)
  })

  it('RLS: cada usuário só vê e altera o que é dele', async () => {
    const p = await playlist()
    const a = await aula(p, 1)
    await como(db, B, async () => {
      expect((await db.query('select * from playlists')).rows).toHaveLength(0)
      expect((await db.query('select * from aulas')).rows).toHaveLength(0)
      await db.query('update aulas set concluida = true where id = $1', [a])
      await db.query('delete from playlists where id = $1', [p])
      await expect(db.query("insert into playlists (user_id, youtube_id, titulo) values ($1, 'PLz', 'x')", [A])).rejects.toThrow(/row-level security/i)
    })
    expect((await db.query<{ concluida: boolean }>('select concluida from aulas where id = $1', [a])).rows[0].concluida).toBe(false)
    await como(db, A, async () => {
      expect((await db.query('select * from playlists')).rows).toHaveLength(1)
    })
  })
})
