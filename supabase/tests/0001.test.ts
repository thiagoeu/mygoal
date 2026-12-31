import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { A, B, como, comoAnon, criarBanco, limpar } from './helpers'

let db: PGlite

beforeAll(async () => {
  db = await criarBanco('0001_init.sql')
})
afterAll(() => db.close())
beforeEach(() => limpar(db))

const materia = (nome: string) => db.query<{ id: string }>('insert into materias (nome) values ($1) returning id', [nome])

async function novaMateria(nome = 'Português'): Promise<string> {
  return (await materia(nome)).rows[0].id
}

const sessao = (materiaId: string, c: { minutos: number; questoes?: number; acertos?: number; data?: string }) =>
  db.query('insert into sessoes (materia_id, data, minutos, questoes, acertos) values ($1, coalesce($2::date, current_date), $3, $4, $5)', [
    materiaId,
    c.data ?? null,
    c.minutos,
    c.questoes ?? 0,
    c.acertos ?? 0,
  ])

describe('materias', () => {
  it('recusa nome repetido sem diferenciar maiúsculas nem espaços nas pontas', async () => {
    await como(db, A, async () => {
      await materia('Direito Constitucional')
      await expect(materia('direito constitucional ')).rejects.toThrow(/duplicate key/i)
    })
  })

  it('permite o mesmo nome para usuários diferentes', async () => {
    await como(db, A, () => materia('Português'))
    await como(db, B, () => materia('Português'))
  })

  it('recusa nome vazio', async () => {
    await como(db, A, async () => {
      await expect(materia('   ')).rejects.toThrow(/check constraint/i)
    })
  })
})

describe('sessoes', () => {
  it('aceita sessão completa, só de leitura e só de questões', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await sessao(m, { minutos: 90, questoes: 30, acertos: 24 })
      await sessao(m, { minutos: 60 })
      await sessao(m, { minutos: 0, questoes: 20, acertos: 15 })
    })
  })

  it('recusa mais certas do que feitas', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await expect(sessao(m, { minutos: 30, questoes: 10, acertos: 12 })).rejects.toThrow(/check constraint/i)
    })
  })

  it('recusa minutos e questões ambos zerados', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await expect(sessao(m, { minutos: 0, questoes: 0 })).rejects.toThrow(/check constraint/i)
    })
  })

  it('recusa mais de 1440 minutos e valores negativos', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await expect(sessao(m, { minutos: 1441 })).rejects.toThrow(/check constraint/i)
      await expect(sessao(m, { minutos: -5, questoes: 1 })).rejects.toThrow(/check constraint/i)
      await expect(sessao(m, { minutos: 10, questoes: -1 })).rejects.toThrow(/check constraint/i)
    })
  })

  it('aceita 1440 minutos e recusa data além da folga de 1 dia', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await sessao(m, { minutos: 1440 })
      const { rows } = await db.query<{ d: string }>("select (current_date + 2)::text as d")
      await expect(sessao(m, { minutos: 30, data: rows[0].d })).rejects.toThrow(/check constraint/i)
    })
  })
})

describe('integridade entre usuários', () => {
  it('a FK composta recusa sessão ligada à matéria de outro usuário', async () => {
    const materiaDeB = await como(db, B, () => novaMateria('Matéria do B'))
    await como(db, A, async () => {
      await expect(sessao(materiaDeB, { minutos: 30 })).rejects.toThrow(/foreign key/i)
    })
  })

  it('a FK composta recusa tópico ligado à matéria de outro usuário', async () => {
    const materiaDeB = await como(db, B, () => novaMateria('Matéria do B'))
    await como(db, A, async () => {
      await expect(db.query("insert into topicos (materia_id, nome) values ($1, 'x')", [materiaDeB])).rejects.toThrow(/foreign key/i)
    })
  })

  it('excluir a matéria apaga tópicos e sessões em cascata', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await db.query("insert into topicos (materia_id, nome) values ($1, 'Crase')", [m])
      await sessao(m, { minutos: 30 })
      await db.query('delete from materias where id = $1', [m])
      const t = await db.query('select 1 from topicos')
      const s = await db.query('select 1 from sessoes')
      expect(t.rows).toHaveLength(0)
      expect(s.rows).toHaveLength(0)
    })
  })
})

describe('RLS', () => {
  it('um usuário não enxerga os dados do outro', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      await sessao(m, { minutos: 30 })
      await db.query('insert into metas (meta_acerto) values (80)')
    })
    await como(db, B, async () => {
      for (const t of ['materias', 'topicos', 'sessoes', 'metas']) {
        const { rows } = await db.query(`select 1 from ${t}`)
        expect(rows, t).toHaveLength(0)
      }
    })
  })

  it('um usuário não escreve em nome do outro', async () => {
    await como(db, B, async () => {
      await expect(db.query('insert into materias (user_id, nome) values ($1, $2)', [A, 'Invasão'])).rejects.toThrow(/row-level security/i)
    })
  })

  it('um usuário não altera nem exclui os dados do outro', async () => {
    await como(db, A, () => novaMateria('Do A'))
    await como(db, B, async () => {
      const up = await db.query("update materias set nome = 'Hackeado'")
      const del = await db.query('delete from materias')
      expect(up.affectedRows).toBe(0)
      expect(del.affectedRows).toBe(0)
    })
    await como(db, A, async () => {
      const { rows } = await db.query<{ nome: string }>('select nome from materias')
      expect(rows).toEqual([{ nome: 'Do A' }])
    })
  })

  it('visitante sem login não acessa nada', async () => {
    await comoAnon(db, async () => {
      await expect(db.query('select 1 from materias')).rejects.toThrow(/permission denied/i)
    })
  })

  it('user_id é preenchido com o usuário logado', async () => {
    await como(db, A, async () => {
      const { rows } = await db.query<{ user_id: string }>("insert into materias (nome) values ('X') returning user_id")
      expect(rows[0].user_id).toBe(A)
    })
  })
})

describe('metas', () => {
  const meta = (c: Record<string, number | null>) =>
    db.query('insert into metas (meta_minutos, meta_questoes, meta_acerto) values ($1, $2, $3)', [
      c.minutos ?? null,
      c.questoes ?? null,
      c.acerto ?? null,
    ])

  it('todas as metas são opcionais', async () => {
    await como(db, A, () => meta({}))
  })

  it('aceita os limites e recusa fora deles', async () => {
    await como(db, A, async () => {
      await meta({ minutos: 30, questoes: 1, acerto: 1 })
      await db.query('delete from metas')
      await meta({ minutos: 10080, questoes: 5000, acerto: 100 })
      await db.query('delete from metas')
      await expect(meta({ minutos: 20 })).rejects.toThrow(/check constraint/i)
      await expect(meta({ minutos: 45 })).rejects.toThrow(/check constraint/i)
      await expect(meta({ minutos: 10110 })).rejects.toThrow(/check constraint/i)
      await expect(meta({ questoes: 0 })).rejects.toThrow(/check constraint/i)
      await expect(meta({ questoes: 5001 })).rejects.toThrow(/check constraint/i)
      await expect(meta({ acerto: 120 })).rejects.toThrow(/check constraint/i)
      await expect(meta({ acerto: 0 })).rejects.toThrow(/check constraint/i)
    })
  })

  it('guarda uma linha por usuário', async () => {
    await como(db, A, async () => {
      await meta({ acerto: 80 })
      await expect(meta({ acerto: 90 })).rejects.toThrow(/duplicate key/i)
    })
  })
})
