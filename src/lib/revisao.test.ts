import { describe, expect, it } from 'vitest'
import { devidas, proximaRevisao } from './revisao'

const r = (dia: string, correta: boolean, id = 'q1') => ({ questao_id: id, correta, respondida_em: `${dia}T12:00:00` })

describe('revisão espaçada', () => {
  it('errou: volta no dia seguinte', () => expect(proximaRevisao([r('2025-03-10', false)])).toBe('2025-03-11'))
  it('cada acerto seguido aumenta o intervalo (3, 7, 14, 30 dias)', () => {
    expect(proximaRevisao([r('2025-03-10', true)])).toBe('2025-03-13')
    expect(proximaRevisao([r('2025-03-01', true), r('2025-03-10', true)])).toBe('2025-03-17')
    expect(proximaRevisao([r('2025-02-01', true), r('2025-02-05', true), r('2025-03-10', true)])).toBe('2025-03-24')
    const muitos = ['2025-01-01', '2025-01-05', '2025-01-10', '2025-01-20', '2025-03-10'].map((d) => r(d, true))
    expect(proximaRevisao(muitos)).toBe('2025-04-09') // o intervalo para em 30 dias
  })
  it('um erro zera a sequência, mesmo depois de acertos', () => {
    expect(proximaRevisao([r('2025-03-01', true), r('2025-03-05', true), r('2025-03-10', false)])).toBe('2025-03-11')
  })
  it('sem respostas não há revisão; a ordem de chegada não importa', () => {
    expect(proximaRevisao([])).toBeNull()
    expect(proximaRevisao([r('2025-03-10', false), r('2025-03-01', true)])).toBe('2025-03-11')
  })
  it('devidas: só as vencidas, da mais atrasada para a menos', () => {
    const rs = [r('2025-03-10', false, 'a'), r('2025-03-01', false, 'b'), r('2025-03-10', true, 'c')]
    expect(devidas(rs, '2025-03-12').map((x) => x.questaoId)).toEqual(['b', 'a']) // c só volta em 13/03
    expect(devidas(rs, '2025-03-13').map((x) => x.questaoId)).toEqual(['b', 'a', 'c'])
  })
})
