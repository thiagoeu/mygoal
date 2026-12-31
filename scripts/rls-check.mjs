// Verifica, contra o Supabase real (local ou nuvem), que um usuário não lê nem grava dados de outro.
// Uso: node --env-file=.env.local scripts/rls-check.mjs   (usa só a chave anon, como o navegador)
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL, chave = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !chave) { console.error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (ex.: --env-file=.env.local).'); process.exit(2) }

let falhas = 0
const confere = (nome, ok, detalhe = '') => { console.log(`${ok ? 'ok  ' : 'FALHA'} ${nome}${ok ? '' : ' ' + detalhe}`); if (!ok) falhas++ }
const sufixo = Date.now() + '-' + Math.floor(Math.random() * 1e6)

async function usuario(rotulo) {
  const c = createClient(url, chave, { auth: { persistSession: false } })
  const { data, error } = await c.auth.signUp({ email: `rls-${rotulo}-${sufixo}@teste.local`, password: 'senha-de-teste-123' })
  if (error || !data.session) throw new Error(`não consegui criar o usuário ${rotulo}: ${error?.message ?? 'confirmação de e-mail ligada?'}`)
  return { c, id: data.user.id }
}
const ok = (r, msg) => { if (r.error) throw new Error(`${msg}: ${r.error.message}`); return r.data }

const A = await usuario('a'), B = await usuario('b')
try {
  // --- dados do A
  const mat = ok(await A.c.from('materias').insert({ nome: 'Matéria do A' }).select().single(), 'materia')
  ok(await A.c.from('sessoes').insert({ materia_id: mat.id, data: new Date().toISOString().slice(0, 10), minutos: 30, questoes: 5, acertos: 3 }), 'sessao')
  const prova = ok(await A.c.from('provas').insert({ banca: 'cebraspe', orgao: 'X', cargo: 'Y', ano: 2024, arquivo_hash: 'h' + sufixo }).select().single(), 'prova')
  const png = new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))], { type: 'image/png' })
  const caminho = `${A.id}/${prova.id}/q1.png`
  ok(await A.c.storage.from('questoes-img').upload(caminho, png, { contentType: 'image/png' }), 'upload')
  const q = ok(await A.c.from('questoes').insert({ prova_id: prova.id, numero: 1, materia_id: mat.id, tipo: 'certo_errado', enunciado: 'Teste', gabarito: 'C', status: 'ok', hash: 'q' + sufixo, imagens: [caminho] }).select().single(), 'questao')
  const resp = ok(await A.c.from('respostas').insert({ questao_id: q.id, resposta: 'E' }).select().single(), 'resposta')
  confere('A: a correção vem do servidor (resposta E, gabarito C = errada)', resp.correta === false)

  // as consultas do app funcionam (inclusive os embeds)
  const emb = await A.c.from('respostas').select('respondida_em,correta,questoes(materia_id,topico_id,anulada,provas(banca))')
  confere('A: consulta do painel (respostas com questão e prova)', !emb.error && emb.data[0]?.questoes?.provas?.banca === 'cebraspe', emb.error?.message)
  const lista = await A.c.rpc('montar_lista', { p_qtd: 5 })
  confere('A: montar_lista devolve a questão', !lista.error && lista.data.length === 1, lista.error?.message)
  const cont = await A.c.from('respostas').select('id, questoes!inner(materia_id)', { count: 'exact', head: true }).eq('questoes.materia_id', mat.id)
  confere('A: contagem de respostas por matéria', !cont.error && cont.count === 1, cont.error?.message)
  confere('A: abre a própria imagem', !(await A.c.storage.from('questoes-img').createSignedUrl(caminho, 60)).error)

  const pl = ok(await A.c.from('playlists').insert({ youtube_id: 'PL' + sufixo, titulo: 'Playlist do A', materia_id: mat.id }).select().single(), 'playlist')
  const au = ok(await A.c.from('aulas').insert({ playlist_id: pl.id, video_id: 'v' + sufixo, posicao: 1, ponto_s: 90 }).select().single(), 'aula')
  const emb2 = await A.c.from('playlists').select('id,titulo,materia_id,aulas(id,posicao,ponto_s,concluida)')
  confere('A: consulta de playlists com aulas', !emb2.error && emb2.data[0]?.aulas?.length === 1, emb2.error?.message)

  // --- B tenta ler
  for (const t of ['materias', 'sessoes', 'provas', 'questoes', 'respostas', 'playlists', 'aulas']) {
    const r = await B.c.from(t).select('*')
    confere(`B não lê ${t} do A`, !r.error && r.data.length === 0, JSON.stringify(r.error ?? r.data))
  }
  confere('B não monta lista com questões do A', (await B.c.rpc('montar_lista', { p_qtd: 5 })).data?.length === 0)
  const img = await B.c.storage.from('questoes-img').createSignedUrl(caminho, 60)
  confere('B não abre a imagem do A', !!img.error || !img.data?.signedUrl)
  confere('B não baixa a imagem do A', !!(await B.c.storage.from('questoes-img').download(caminho)).error)

  // --- B tenta gravar
  confere('B não cria sessão na matéria do A', !!(await B.c.from('sessoes').insert({ materia_id: mat.id, data: new Date().toISOString().slice(0, 10), minutos: 10 })).error)
  confere('B não registra resposta a questão do A', !!(await B.c.from('respostas').insert({ questao_id: q.id, resposta: 'C' })).error)
  confere('B não envia imagem para a pasta do A', !!(await B.c.storage.from('questoes-img').upload(`${A.id}/x.png`, png, { contentType: 'image/png' })).error)
  confere('B não cria playlist ligada à matéria do A', !!(await B.c.from('playlists').insert({ youtube_id: 'PLb' + sufixo, titulo: 'x', materia_id: mat.id })).error)
  await B.c.from('aulas').update({ ponto_s: 5, concluida: true }).eq('id', au.id)
  await B.c.from('playlists').delete().eq('id', pl.id)
  await B.c.from('materias').update({ nome: 'invadida' }).eq('id', mat.id)
  await B.c.from('questoes').delete().eq('id', q.id)
  const depois = ok(await A.c.from('materias').select('nome').eq('id', mat.id), 'releitura')
  const aindaQ = ok(await A.c.from('questoes').select('id').eq('id', q.id), 'releitura q')
  const aulaDepois = ok(await A.c.from('aulas').select('ponto_s,concluida').eq('id', au.id), 'releitura aula')
  confere('B não altera nem apaga dados do A', depois[0]?.nome === 'Matéria do A' && aindaQ.length === 1 && aulaDepois[0]?.ponto_s === 90 && aulaDepois[0]?.concluida === false)
  confere('a resposta confirmada não pode ser alterada (sem UPDATE)', (await A.c.from('respostas').update({ resposta: 'C' }).eq('id', resp.id).select()).data?.length !== 1)
} finally {
  // limpeza: apagar as matérias leva junto sessões, questões e respostas; as provas e imagens são apagadas à parte
  for (const u of [A, B]) {
    const { data } = await u.c.storage.from('questoes-img').list(u.id)
    for (const pasta of data ?? []) {
      const { data: arq } = await u.c.storage.from('questoes-img').list(`${u.id}/${pasta.name}`)
      await u.c.storage.from('questoes-img').remove((arq ?? []).map((a) => `${u.id}/${pasta.name}/${a.name}`))
    }
    await u.c.from('provas').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await u.c.from('materias').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  }
}
console.log(falhas ? `\n${falhas} verificação(ões) falharam` : '\nTodas as verificações passaram')
process.exit(falhas ? 1 : 0)
