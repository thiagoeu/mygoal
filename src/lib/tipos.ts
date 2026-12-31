export type Materia = { id: string; nome: string }
export type Topico = { id: string; materia_id: string; nome: string; concluido: boolean }
export type Sessao = { id: string; materia_id: string; data: string; minutos: number; questoes: number; acertos: number; observacao: string | null }
export type Prova = { id: string; banca: string; orgao: string; cargo: string; ano: number; tipo: string | null }
export type Questao = {
  id: string; prova_id: string; numero: number; materia_id: string | null; topico_id: string | null
  assunto_confirmado: boolean; tipo: 'multipla_escolha' | 'certo_errado'; enunciado: string
  alternativas: Record<string, string> | null; gabarito: string | null; anulada: boolean
  status: 'ok' | 'revisar'; motivo_revisao: string | null; texto_id: string | null; imagens: string[]
}
export type QuestaoCompleta = Questao & { provas: Prova | null; textos: { conteudo: string } | null }
