import { diaLocal, somarDias } from './stats'

// Revisão espaçada em degraus (1, 3, 7, 14 e 30 dias): errou = volta amanhã; cada acerto seguido afasta a próxima revisão.
export const DEGRAUS = [1, 3, 7, 14, 30]

export type RespostaQuestao = { questao_id: string; correta: boolean; respondida_em: string }

/** Dia (AAAA-MM-DD, local) em que a questão volta, a partir do histórico de respostas dela. */
export function proximaRevisao(historico: { correta: boolean; respondida_em: string }[]): string | null {
  if (historico.length === 0) return null
  const h = [...historico].sort((a, b) => a.respondida_em.localeCompare(b.respondida_em))
  let acertosSeguidos = 0
  for (let i = h.length - 1; i >= 0 && h[i].correta; i--) acertosSeguidos++
  return somarDias(diaLocal(h[h.length - 1].respondida_em), DEGRAUS[Math.min(acertosSeguidos, DEGRAUS.length - 1)])
}

/** Questões que já podem ser revisadas hoje, da mais atrasada para a menos. */
export function devidas(respostas: RespostaQuestao[], hoje: string): { questaoId: string; dia: string }[] {
  const por = new Map<string, RespostaQuestao[]>()
  for (const r of respostas) por.set(r.questao_id, [...(por.get(r.questao_id) ?? []), r])
  return [...por]
    .map(([questaoId, h]) => ({ questaoId, dia: proximaRevisao(h)! }))
    .filter((x) => x.dia <= hoje)
    .sort((a, b) => a.dia.localeCompare(b.dia))
}
