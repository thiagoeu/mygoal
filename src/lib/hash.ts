// Mesmo hash do importador (importador/texto.py: hash_texto), para que a mesma questão não entre duas vezes.
const normalizar = (s: string) =>
  s.normalize('NFKC').replace(/\u00ad/g, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

export async function hashTexto(...partes: string[]): Promise<string> {
  const bytes = new TextEncoder().encode(partes.map(normalizar).join('\n'))
  const h = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const hashQuestao = (contexto: string, enunciado: string, alternativas: Record<string, string>) =>
  hashTexto(contexto, enunciado, ...Object.entries(alternativas).map(([k, v]) => `${k}:${v}`))
