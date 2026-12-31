import { expect, it } from 'vitest'
import { hashQuestao } from './hash'

// valores gerados pelo importador em Python: os dois lados precisam concordar
it('gera o mesmo hash do importador', async () => {
  expect(await hashQuestao('Texto Base', 'Olá  Mundo ção', { A: 'Sim', B: 'Não' })).toBe('dcd77964c7ece8b574079ad84c7f34ff81f81c02685cccacf000828e9a5d8c84')
  expect(await hashQuestao('', 'Julgue', { K: 'x' })).toBe('56467dbb6ab3f5a8a246596f127aa08575136ba55c542f141a40b12f3b22b421')
})
