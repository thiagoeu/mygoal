// Confere, no YouTube, se cada playlist do catálogo existe e se o título ainda é o mesmo.
// Uso: node scripts/conferir-playlists.mjs   (precisa de internet; não usa nenhuma chave)
import { readFileSync } from 'node:fs'

const fonte = readFileSync(new URL('../src/data/trilhas.ts', import.meta.url), 'utf8')
const itens = [...fonte.matchAll(/youtubeId: '([^']+)', titulo: '((?:[^'\\]|\\.)*)'/g)].map((m) => ({ id: m[1], titulo: m[2].replace(/\\'/g, "'") }))
let falhas = 0
for (const { id, titulo } of itens) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/playlist?list=${id}`)}`
  const r = await fetch(url).catch(() => null)
  if (!r?.ok) { falhas++; console.log(`FALHOU  ${id}  (${r?.status ?? 'sem rede'})  ${titulo}`); continue }
  const d = await r.json()
  const igual = d.title.trim() === titulo.trim()
  if (!igual) falhas++
  console.log(`${igual ? 'ok     ' : 'TITULO '} ${id}  ${igual ? titulo : `catálogo: "${titulo}" / YouTube: "${d.title}"`}`)
}
console.log(falhas ? `\n${falhas} problema(s) em ${itens.length} playlists` : `\nTodas as ${itens.length} playlists existem e os títulos batem`)
process.exit(falhas ? 1 : 0)
