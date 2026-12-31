import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { A, B, como, criarBanco, limpar } from './helpers'

let db: PGlite

beforeAll(async () => {
  db = await criarBanco('0001_init.sql', '0002_questoes.sql')
})
afterAll(() => db.close())
beforeEach(() => limpar(db))

let seq = 0
const ALT5 = JSON.stringify({ A: 'a', B: 'b', C: 'c', D: 'd', E: 'e' })
const ALT4 = JSON.stringify({ A: 'a', B: 'b', C: 'c', D: 'd' })

const id = async (sql: string, params: unknown[] = []) => (await db.query<{ id: string }>(sql, params)).rows[0].id

const novaMateria = (nome = `Matéria ${++seq}`) => id('insert into materias (nome) values ($1) returning id', [nome])
const novoTopico = (materia: string, nome = `Tópico ${++seq}`) =>
  id('insert into topicos (materia_id, nome) values ($1, $2) returning id', [materia, nome])
const novaProva = (c: { banca?: string; ano?: number } = {}) =>
  id(
    "insert into provas (banca, orgao, cargo, ano, tipo, arquivo_hash) values ($1, 'Órgão', 'Cargo', $2, 'Tipo 1', $3) returning id",
    [c.banca ?? 'Cebraspe', c.ano ?? 2024, `arq${++seq}`],
  )

type Q = {
  prova: string
  materia?: string | null
  topico?: string | null
  tipo?: string
  alternativas?: string | null
  gabarito?: string | null
  anulada?: boolean
  status?: string
  texto?: string | null
  hash?: string
  numero?: number
}
const novaQuestao = (q: Q) => {
  const tipo = q.tipo ?? 'multipla_escolha'
  const alternativas = q.alternativas === undefined ? (tipo === 'multipla_escolha' ? ALT5 : null) : q.alternativas
  return id(
    `insert into questoes (prova_id, numero, materia_id, topico_id, tipo, enunciado, alternativas, gabarito, anulada, status, texto_id, hash)
     values ($1, $2, $3, $4, $5, 'Enunciado', $6::jsonb, $7, $8, $9, $10, $11) returning id`,
    [
      q.prova,
      q.numero ?? ++seq,
      q.materia ?? null,
      q.topico ?? null,
      tipo,
      alternativas,
      q.gabarito === undefined ? 'C' : q.gabarito,
      q.anulada ?? false,
      q.status ?? 'ok',
      q.texto ?? null,
      q.hash ?? `h${++seq}`,
    ],
  )
}
const responder = (questao: string, resposta: string, extra = '') =>
  db.query(`insert into respostas (questao_id, resposta${extra ? ', ' + extra.split('=')[0] : ''}) values ($1, $2${extra ? ', ' + extra.split('=')[1] : ''})`, [questao, resposta])
const correta = async (questao: string) =>
  (await db.query<{ correta: boolean }>('select correta from respostas where questao_id = $1 order by respondida_em desc limit 1', [questao])).rows[0].correta

describe('questoes: constraints', () => {
  it('recusa "ok" sem gabarito e sem matéria, mas aceita "ok" anulada sem gabarito', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      await expect(novaQuestao({ prova: p, materia: m, gabarito: null })).rejects.toThrow(/check constraint/i)
      await expect(novaQuestao({ prova: p, materia: null })).rejects.toThrow(/check constraint/i)
      await novaQuestao({ prova: p, materia: m, gabarito: null, anulada: true })
    })
  })

  it('aceita "revisar" sem matéria e sem gabarito', async () => {
    await como(db, A, async () => {
      const p = await novaProva()
      await novaQuestao({ prova: p, materia: null, gabarito: null, status: 'revisar' })
    })
  })

  it('o gabarito precisa existir entre as alternativas ou ser C/E em certo ou errado', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      await expect(novaQuestao({ prova: p, materia: m, alternativas: ALT4, gabarito: 'E' })).rejects.toThrow(/check constraint/i)
      await expect(novaQuestao({ prova: p, materia: m, tipo: 'certo_errado', gabarito: 'A' })).rejects.toThrow(/check constraint/i)
      await expect(novaQuestao({ prova: p, materia: m, gabarito: 'Z' })).rejects.toThrow(/check constraint/i)
      await novaQuestao({ prova: p, materia: m, alternativas: ALT4, gabarito: 'D' })
      await novaQuestao({ prova: p, materia: m, tipo: 'certo_errado', gabarito: 'E' })
    })
  })

  it('hash e arquivo_hash são únicos por usuário, e o número é único na prova', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      await novaQuestao({ prova: p, materia: m, hash: 'igual', numero: 1 })
      await expect(novaQuestao({ prova: p, materia: m, hash: 'igual', numero: 2 })).rejects.toThrow(/duplicate key/i)
      await expect(novaQuestao({ prova: p, materia: m, hash: 'outro', numero: 1 })).rejects.toThrow(/duplicate key/i)
      await db.query("insert into provas (banca, orgao, cargo, ano, arquivo_hash) values ('x', 'x', 'x', 2024, 'mesmo')")
      await expect(
        db.query("insert into provas (banca, orgao, cargo, ano, arquivo_hash) values ('x', 'x', 'x', 2024, 'mesmo')"),
      ).rejects.toThrow(/duplicate key/i)
    })
    await como(db, B, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      await novaQuestao({ prova: p, materia: m, hash: 'igual' })
      await db.query("insert into provas (banca, orgao, cargo, ano, arquivo_hash) values ('x', 'x', 'x', 2024, 'mesmo')")
    })
  })
})

describe('respostas', () => {
  it('calcula `correta` no servidor, ignorando o que o cliente mandar', async () => {
    await como(db, A, async () => {
      const q = await novaQuestao({ prova: await novaProva(), materia: await novaMateria(), gabarito: 'C' })
      await responder(q, 'B', 'correta=true')
      expect(await correta(q)).toBe(false)
      await responder(q, 'C', 'correta=false')
      expect(await correta(q)).toBe(true)
    })
  })

  it('recusa resposta a questão anulada ou em revisão', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      const anulada = await novaQuestao({ prova: p, materia: m, gabarito: null, anulada: true })
      const revisar = await novaQuestao({ prova: p, materia: m, status: 'revisar' })
      await expect(responder(anulada, 'A')).rejects.toThrow(/não está disponível/i)
      await expect(responder(revisar, 'A')).rejects.toThrow(/não está disponível/i)
    })
  })

  it('recusa resposta que a questão não admite', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      const abcd = await novaQuestao({ prova: p, materia: m, alternativas: ALT4, gabarito: 'A' })
      const ce = await novaQuestao({ prova: p, materia: m, tipo: 'certo_errado', gabarito: 'C' })
      await expect(responder(abcd, 'E')).rejects.toThrow(/não tem essa alternativa/i)
      await expect(responder(abcd, 'Z')).rejects.toThrow(/não tem essa alternativa/i)
      await expect(responder(ce, 'A')).rejects.toThrow(/certo ou errado/i)
      await responder(ce, 'E')
      expect(await correta(ce)).toBe(false)
    })
  })

  it('uma resposta confirmada não pode ser alterada', async () => {
    await como(db, A, async () => {
      const q = await novaQuestao({ prova: await novaProva(), materia: await novaMateria() })
      await responder(q, 'A')
      await expect(db.query("update respostas set resposta = 'C', correta = true")).rejects.toThrow(/permission denied/i)
    })
  })

  it('recalcula as respostas ao corrigir o gabarito', async () => {
    await como(db, A, async () => {
      const q = await novaQuestao({ prova: await novaProva(), materia: await novaMateria(), gabarito: 'C' })
      await responder(q, 'B')
      expect(await correta(q)).toBe(false)
      await db.query("update questoes set gabarito = 'B' where id = $1", [q])
      expect(await correta(q)).toBe(true)
      await db.query("update questoes set gabarito = 'D' where id = $1", [q])
      expect(await correta(q)).toBe(false)
    })
  })
})

describe('cascatas', () => {
  it('excluir o tópico mantém a questão "sem assunto" e preserva o user_id', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const t = await novoTopico(m)
      const q = await novaQuestao({ prova: await novaProva(), materia: m, topico: t })
      await db.query('delete from topicos where id = $1', [t])
      const { rows } = await db.query<{ topico_id: string | null; user_id: string }>('select topico_id, user_id from questoes where id = $1', [q])
      expect(rows).toEqual([{ topico_id: null, user_id: A }])
    })
  })

  it('excluir a matéria apaga questões e, por elas, as respostas', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const q = await novaQuestao({ prova: await novaProva(), materia: m })
      await responder(q, 'A')
      await db.query('delete from materias where id = $1', [m])
      expect((await db.query('select 1 from questoes')).rows).toHaveLength(0)
      expect((await db.query('select 1 from respostas')).rows).toHaveLength(0)
    })
  })

  it('excluir a prova apaga textos e questões; excluir o texto só solta a questão', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      const texto = await id("insert into textos (prova_id, conteudo) values ($1, 'Texto base') returning id", [p])
      const q = await novaQuestao({ prova: p, materia: m, texto })
      await db.query('delete from textos where id = $1', [texto])
      const { rows } = await db.query<{ texto_id: string | null; user_id: string }>('select texto_id, user_id from questoes where id = $1', [q])
      expect(rows).toEqual([{ texto_id: null, user_id: A }])
      await db.query('delete from provas where id = $1', [p])
      expect((await db.query('select 1 from questoes')).rows).toHaveLength(0)
    })
  })
})

describe('isolamento por RLS', () => {
  it('B não enxerga provas, questões nem respostas de A', async () => {
    await como(db, A, async () => {
      const q = await novaQuestao({ prova: await novaProva(), materia: await novaMateria() })
      await responder(q, 'A')
    })
    await como(db, B, async () => {
      for (const t of ['provas', 'textos', 'questoes', 'respostas']) {
        expect((await db.query(`select 1 from ${t}`)).rows, t).toHaveLength(0)
      }
    })
  })

  it('B não liga questão à prova de A nem responde a questão de A', async () => {
    const { q, p } = await como(db, A, async () => {
      const p = await novaProva()
      return { p, q: await novaQuestao({ prova: p, materia: await novaMateria() }) }
    })
    await como(db, B, async () => {
      const m = await novaMateria()
      await expect(novaQuestao({ prova: p, materia: m })).rejects.toThrow(/foreign key/i)
      await expect(responder(q, 'A')).rejects.toThrow(/questão não encontrada/i)
    })
  })
})

describe('montar_lista', () => {
  const lista = async (a: { banca?: string; materia?: string; topico?: string; ano?: number; qtd?: number; naoResolvidas?: boolean; erradas?: boolean }) =>
    (
      await db.query<{ id: string }>('select id from montar_lista($1::text, $2::uuid, $3::uuid, $4::int, $5::int, $6::boolean, $7::boolean)', [
        a.banca ?? null,
        a.materia ?? null,
        a.topico ?? null,
        a.ano ?? null,
        a.qtd ?? 100,
        a.naoResolvidas ?? false,
        a.erradas ?? false,
      ])
    ).rows.map((r) => r.id)

  it('respeita os filtros de banca (sem diferenciar maiúsculas), matéria, tópico e ano', async () => {
    await como(db, A, async () => {
      const m1 = await novaMateria()
      const m2 = await novaMateria()
      const t = await novoTopico(m1)
      const pCeb = await novaProva({ banca: 'Cebraspe', ano: 2023 })
      const pFgv = await novaProva({ banca: 'FGV', ano: 2024 })
      const q1 = await novaQuestao({ prova: pCeb, materia: m1, topico: t })
      const q2 = await novaQuestao({ prova: pCeb, materia: m2 })
      const q3 = await novaQuestao({ prova: pFgv, materia: m1 })
      expect((await lista({})).sort()).toEqual([q1, q2, q3].sort())
      expect((await lista({ banca: 'cebraspe' })).sort()).toEqual([q1, q2].sort())
      expect((await lista({ materia: m1 })).sort()).toEqual([q1, q3].sort())
      expect(await lista({ topico: t })).toEqual([q1])
      expect(await lista({ ano: 2024 })).toEqual([q3])
      expect(await lista({ banca: 'FGV', materia: m2 })).toEqual([])
    })
  })

  it('nunca devolve questões anuladas ou em revisão', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      const ok = await novaQuestao({ prova: p, materia: m })
      await novaQuestao({ prova: p, materia: m, gabarito: null, anulada: true })
      await novaQuestao({ prova: p, materia: m, status: 'revisar' })
      expect(await lista({})).toEqual([ok])
    })
  })

  it('limita a quantidade, com mínimo de 1', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      for (let i = 0; i < 5; i++) await novaQuestao({ prova: p, materia: m })
      expect(await lista({ qtd: 3 })).toHaveLength(3)
      expect(await lista({ qtd: 0 })).toHaveLength(1)
    })
  })

  it('"só não resolvidas" tira as que já têm resposta', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      const feita = await novaQuestao({ prova: p, materia: m })
      const nova = await novaQuestao({ prova: p, materia: m })
      await responder(feita, 'A')
      expect(await lista({ naoResolvidas: true })).toEqual([nova])
    })
  })

  it('"só as que errei" usa a resposta mais recente de cada questão', async () => {
    await como(db, A, async () => {
      const m = await novaMateria()
      const p = await novaProva()
      const [errouDepoisAcertou, errou, acertouDepoisErrou, semResposta] = await Promise.all([0, 1, 2, 3].map(() => novaQuestao({ prova: p, materia: m, gabarito: 'C' })))
      const em = (min: number) => `respondida_em=now() - interval '${min} minutes'`
      await responder(errouDepoisAcertou, 'A', em(30))
      await responder(errouDepoisAcertou, 'C', em(10))
      await responder(errou, 'A', em(5))
      await responder(acertouDepoisErrou, 'C', em(30))
      await responder(acertouDepoisErrou, 'B', em(10))
      expect(semResposta).toBeTruthy()
      expect((await lista({ erradas: true })).sort()).toEqual([errou, acertouDepoisErrou].sort())
    })
  })

  it('só devolve questões do próprio usuário', async () => {
    await como(db, A, async () => {
      await novaQuestao({ prova: await novaProva(), materia: await novaMateria() })
    })
    await como(db, B, async () => {
      expect(await lista({})).toEqual([])
    })
  })
})

describe('storage: imagens das questões', () => {
  it('o bucket existe e é privado', async () => {
    const { rows } = await db.query<{ public: boolean }>("select public from storage.buckets where id = 'questoes-img'")
    expect(rows).toEqual([{ public: false }])
  })

  it('cada usuário só grava e lê na própria pasta', async () => {
    const put = (nome: string) => db.query("insert into storage.objects (bucket_id, name) values ('questoes-img', $1)", [nome])
    await como(db, A, async () => {
      await put(`${A}/prova1/figura.png`)
      await expect(put(`${B}/prova1/figura.png`)).rejects.toThrow(/row-level security/i)
      await expect(put('figura-solta.png')).rejects.toThrow(/row-level security/i)
    })
    await como(db, B, async () => {
      expect((await db.query('select 1 from storage.objects')).rows).toHaveLength(0)
    })
    await como(db, A, async () => {
      expect((await db.query('select 1 from storage.objects')).rows).toHaveLength(1)
    })
  })
})
