import { describe, expect, it } from 'vitest'
import { lerTudo } from './paginar'
import {
  diaLocal, eventosDeRespostas, eventosDeSessoes, evolucaoSemanal, inicioDaSemana, porAssuntoEBanca, porMateria,
  progressoMetas, resumo, semanaAtualVsAnterior, sugestaoFoco, type Evento, type RespostaBruta,
} from './stats'

const ev = (o: Partial<Evento>): Evento => ({ data: '2025-03-12', materiaId: 'm1', topicoId: null, banca: null, minutos: 0, questoes: 0, acertos: 0, ...o })
const resp = (o: Partial<RespostaBruta['questoes']> & { quando?: string; correta?: boolean } = {}): RespostaBruta => ({
  respondida_em: o.quando ?? '2025-03-12T15:00:00', correta: o.correta ?? true,
  questoes: { materia_id: 'm1', topico_id: null, anulada: false, provas: { banca: 'cebraspe' }, ...o },
})

describe('stats', () => {
  it('taxa é ponderada pelas questões, não a média das taxas', () => {
    const r = resumo([ev({ questoes: 10, acertos: 9 }), ev({ questoes: 90, acertos: 45 })])
    expect(r.taxa).toBeCloseTo(54)
  })

  it('sem questões a taxa é nula (e não zero)', () => expect(resumo([ev({ minutos: 30 })]).taxa).toBeNull())

  it('semanas vão de segunda a domingo', () => {
    expect(inicioDaSemana('2025-03-09')).toBe('2025-03-03') // domingo pertence à semana que começou na segunda
    expect(inicioDaSemana('2025-03-10')).toBe('2025-03-10') // segunda abre a semana
    const eventos = [ev({ data: '2025-03-09', minutos: 60 }), ev({ data: '2025-03-10', minutos: 30 })]
    const s = semanaAtualVsAnterior(eventos, '2025-03-12')
    expect(s.atual.minutos).toBe(30)
    expect(s.anterior.minutos).toBe(60)
  })

  it('resposta às 23h30 conta no dia local', () => {
    const d = new Date(2025, 2, 12, 23, 30)
    expect(diaLocal(d)).toBe('2025-03-12')
    expect(eventosDeRespostas([resp({ quando: d.toISOString() })])[0].data).toBe('2025-03-12')
  })

  it('soma sessões e respostas, mas o tempo vem só das sessões', () => {
    const eventos = [
      ...eventosDeSessoes([{ data: '2025-03-12', materia_id: 'm1', minutos: 60, questoes: 10, acertos: 8 }]),
      ...eventosDeRespostas([resp({ correta: true }), resp({ correta: false })]),
    ]
    expect(resumo(eventos)).toMatchObject({ minutos: 60, questoes: 12, acertos: 9 })
  })

  it('descarta respostas a questões anuladas', () => {
    expect(eventosDeRespostas([resp({ anulada: true }), resp({})])).toHaveLength(1)
  })

  it('evolução semanal inclui semanas sem estudo', () => {
    const e = evolucaoSemanal([ev({ data: '2025-03-12', minutos: 60 })], '2025-03-12', 4)
    expect(e.map((s) => s.minutos)).toEqual([0, 0, 0, 60])
    expect(e[0].taxa).toBeNull()
  })

  it('por matéria agrupa e por assunto/banca usa "sem assunto" para topico nulo', () => {
    const eventos = eventosDeRespostas([resp({ topico_id: 't1' }), resp({}), resp({ correta: false })])
    expect(porMateria(eventos)).toHaveLength(1)
    const { porAssunto, porBanca } = porAssuntoEBanca([...eventos, ...eventosDeSessoes([{ data: '2025-03-12', materia_id: 'm1', minutos: 30, questoes: 5, acertos: 5 }])])
    expect(porAssunto.find((a) => a.topicoId === null)?.questoes).toBe(2)
    expect(porAssunto.find((a) => a.topicoId === 't1')?.questoes).toBe(1)
    expect(porBanca).toEqual([expect.objectContaining({ banca: 'cebraspe', questoes: 3 })]) // a sessão não tem banca
  })

  it('sugestão de foco: menor taxa primeiro, empate pelas questões, e exige mínimo de questões', () => {
    const linhas = [
      { materiaId: 'a', minutos: 0, questoes: 20, acertos: 10, taxa: 50 },
      { materiaId: 'b', minutos: 0, questoes: 40, acertos: 20, taxa: 50 },
      { materiaId: 'c', minutos: 0, questoes: 3, acertos: 0, taxa: 0 }, // poucas questões: ignorada
      { materiaId: 'd', minutos: 0, questoes: 10, acertos: 3, taxa: 30 },
    ]
    const nomes = new Map([['a', 'A'], ['b', 'B'], ['d', 'D']])
    expect(sugestaoFoco(linhas, nomes).map((l) => l.materiaId)).toEqual(['d', 'b', 'a'])
    expect(sugestaoFoco([], nomes)).toEqual([])
  })

  it('metas: progresso, meta batida e meta de acerto sem questões na semana', () => {
    const semana = { minutos: 600, questoes: 0, acertos: 0, taxa: null }
    const p = progressoMetas({ meta_minutos: 300, meta_questoes: 100, meta_acerto: 70 }, semana)
    expect(p.minutos).toMatchObject({ batida: true, pct: 100 })
    expect(p.questoes).toMatchObject({ batida: false, pct: 0 })
    expect(p.acerto).toMatchObject({ atual: null, batida: false })
    expect(progressoMetas(null, semana)).toEqual({ minutos: null, questoes: null, acerto: null })
    expect(progressoMetas({ meta_minutos: null, meta_questoes: null, meta_acerto: 70 }, { ...semana, questoes: 10, acertos: 8, taxa: 80 }).acerto?.batida).toBe(true)
  })
})

describe('lerTudo', () => {
  it('lê todas as 2500 linhas em páginas de 1000', async () => {
    const base = Array.from({ length: 2500 }, (_, i) => i)
    let chamadas = 0
    const lidas = await lerTudo<number>(async (de, ate) => {
      chamadas++
      return { data: base.slice(de, ate + 1), error: null }
    })
    expect(lidas).toHaveLength(2500)
    expect(chamadas).toBe(3)
  })

  it('propaga o erro', async () => {
    await expect(lerTudo(async () => ({ data: null, error: { message: 'falhou' } }))).rejects.toThrow('falhou')
  })
})
