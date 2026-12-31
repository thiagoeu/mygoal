// Estatísticas: funções puras sobre "eventos". Uma sessão vira um evento com seus minutos e questões;
// uma resposta vira um evento com minutos 0 e 1 questão (acerto 0 ou 1). Assim o tempo vem só das sessões.

export type Evento = {
  data: string // AAAA-MM-DD no fuso local
  materiaId: string
  topicoId: string | null
  banca: string | null
  minutos: number
  questoes: number
  acertos: number
}

export type Resumo = { minutos: number; questoes: number; acertos: number; taxa: number | null }

export type SessaoBruta = { data: string; materia_id: string; minutos: number; questoes: number; acertos: number }
export type RespostaBruta = {
  respondida_em: string
  correta: boolean
  questoes: { materia_id: string | null; topico_id: string | null; anulada: boolean; provas: { banca: string } | null } | null
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Dia local (AAAA-MM-DD) de um instante: uma resposta às 23h30 conta no dia em que o usuário a deu. */
export function diaLocal(instante: string | Date): string {
  const d = typeof instante === 'string' ? new Date(instante) : instante
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const paraData = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(a, m - 1, d, 12) // meio-dia: imune a horário de verão
}

export function somarDias(dia: string, n: number): string {
  const d = paraData(dia)
  d.setDate(d.getDate() + n)
  return diaLocal(d)
}

/** Segunda-feira da semana do dia (semanas vão de segunda a domingo). */
export function inicioDaSemana(dia: string): string {
  return somarDias(dia, -((paraData(dia).getDay() + 6) % 7))
}

export const taxa = (acertos: number, questoes: number) => (questoes > 0 ? (acertos / questoes) * 100 : null)

export function eventosDeSessoes(sessoes: SessaoBruta[]): Evento[] {
  return sessoes.map((s) => ({
    data: s.data, materiaId: s.materia_id, topicoId: null, banca: null,
    minutos: s.minutos, questoes: s.questoes, acertos: s.acertos,
  }))
}

/** Respostas viram eventos; as de questões anuladas ou sem matéria ficam de fora. */
export function eventosDeRespostas(respostas: RespostaBruta[]): Evento[] {
  return respostas.flatMap((r) => {
    const q = r.questoes
    if (!q || q.anulada || !q.materia_id) return []
    return [{
      data: diaLocal(r.respondida_em), materiaId: q.materia_id, topicoId: q.topico_id, banca: q.provas?.banca ?? null,
      minutos: 0, questoes: 1, acertos: r.correta ? 1 : 0,
    }]
  })
}

export function resumo(eventos: Evento[]): Resumo {
  const r = eventos.reduce(
    (a, e) => ({ minutos: a.minutos + e.minutos, questoes: a.questoes + e.questoes, acertos: a.acertos + e.acertos }),
    { minutos: 0, questoes: 0, acertos: 0 },
  )
  return { ...r, taxa: taxa(r.acertos, r.questoes) }
}

const entre = (eventos: Evento[], de: string, ate: string) => eventos.filter((e) => e.data >= de && e.data <= ate)

export function semanaAtualVsAnterior(eventos: Evento[], hoje: string) {
  const ini = inicioDaSemana(hoje)
  const antes = somarDias(ini, -7)
  return {
    inicio: ini,
    atual: resumo(entre(eventos, ini, somarDias(ini, 6))),
    anterior: resumo(entre(eventos, antes, somarDias(ini, -1))),
  }
}

function agrupar<T extends string | null>(eventos: Evento[], chave: (e: Evento) => T) {
  const m = new Map<T, Evento[]>()
  for (const e of eventos) m.set(chave(e), [...(m.get(chave(e)) ?? []), e])
  return [...m].map(([k, es]) => ({ chave: k, ...resumo(es) }))
}

export const porMateria = (eventos: Evento[]) =>
  agrupar(eventos, (e) => e.materiaId).map(({ chave, ...r }) => ({ materiaId: chave, ...r }))

/** Por assunto (`topicoId` nulo = "sem assunto") e por banca; só as respostas têm assunto e banca. */
export function porAssuntoEBanca(eventos: Evento[]) {
  const respostas = eventos.filter((e) => e.banca !== null)
  return {
    porAssunto: agrupar(respostas, (e) => e.topicoId).map(({ chave, ...r }) => ({ topicoId: chave, ...r })),
    porBanca: agrupar(respostas, (e) => e.banca).map(({ chave, ...r }) => ({ banca: chave as string, ...r })),
  }
}

/** As matérias com menor taxa de acerto (mínimo de questões para não decidir por 1 ou 2 respostas). */
export function sugestaoFoco(linhas: ReturnType<typeof porMateria>, nomes: Map<string, string>, minimo = 10, max = 3) {
  return linhas
    .filter((l) => l.taxa !== null && l.questoes >= minimo)
    .sort(
      (a, b) =>
        a.taxa! - b.taxa! || b.questoes - a.questoes || (nomes.get(a.materiaId) ?? '').localeCompare(nomes.get(b.materiaId) ?? ''),
    )
    .slice(0, max)
}

export function evolucaoSemanal(eventos: Evento[], hoje: string, semanas = 12) {
  const ini = inicioDaSemana(hoje)
  return Array.from({ length: semanas }, (_, i) => {
    const s = somarDias(ini, -7 * (semanas - 1 - i))
    return { semana: s, ...resumo(entre(eventos, s, somarDias(s, 6))) }
  })
}

export type Meta = { meta_minutos: number | null; meta_questoes: number | null; meta_acerto: number | null }

export function progressoMetas(meta: Meta | null, semana: Resumo) {
  const barra = (alvo: number | null, feito: number) =>
    alvo === null ? null : { alvo, feito, pct: Math.min(100, (feito / alvo) * 100), batida: feito >= alvo }
  return {
    minutos: barra(meta?.meta_minutos ?? null, semana.minutos),
    questoes: barra(meta?.meta_questoes ?? null, semana.questoes),
    acerto:
      meta?.meta_acerto == null
        ? null
        : { alvo: meta.meta_acerto, atual: semana.taxa, batida: semana.taxa !== null && semana.taxa >= meta.meta_acerto },
  }
}

export function formatarMinutos(m: number): string {
  const h = Math.floor(m / 60)
  return h > 0 ? `${h}h${pad(m % 60)}` : `${m} min`
}
