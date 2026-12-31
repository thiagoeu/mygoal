import type { QuestaoCompleta } from '../lib/tipos'
import { Imagens } from '../ui'

/** Mostra uma questão (texto associado, enunciado, figuras e alternativas). `onEscolher` torna as alternativas clicáveis. */
export function QuestaoView({ q, escolhida, onEscolher, revelar }: { q: QuestaoCompleta; escolhida?: string | null; onEscolher?: (l: string) => void; revelar?: boolean }) {
  const opcoes: [string, string][] = q.tipo === 'certo_errado' ? [['C', 'Certo'], ['E', 'Errado']] : Object.entries(q.alternativas ?? {})
  return (
    <div>
      {q.textos && <div className="mb-3 whitespace-pre-line rounded-md bg-slate-50 p-3 text-sm">{q.textos.conteudo}</div>}
      <p className="whitespace-pre-line">{q.enunciado}</p>
      <Imagens caminhos={q.imagens} />
      <ul className="mt-3 space-y-2">
        {opcoes.map(([letra, texto]) => {
          const certa = revelar && q.gabarito === letra
          const errada = revelar && escolhida === letra && q.gabarito !== letra
          return (
            <li key={letra}>
              <button type="button" disabled={!onEscolher || revelar} onClick={() => onEscolher?.(letra)}
                className={`w-full rounded-md border px-3 py-2 text-left text-sm ${certa ? 'border-green-500 bg-green-50' : errada ? 'border-red-500 bg-red-50' : escolhida === letra ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white'} ${onEscolher && !revelar ? 'hover:bg-slate-50' : ''}`}>
                <b className="mr-2">{q.tipo === 'certo_errado' ? '' : letra}</b>{texto}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export const SELECAO_QUESTAO = '*, provas(id,banca,orgao,cargo,ano,tipo), textos(conteudo)'
