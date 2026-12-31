import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { aoAdicionar, TRILHAS, type Trilha } from '../data/trilhas'
import { progresso, proximaDaTrilha } from '../lib/aulas'
import { cadastrarPlaylist, carregarAulas, materiaPorNome, type AulaCompleta, type Playlist } from '../lib/playlists'
import { cx, Erro, Titulo } from '../ui'
import { Barra } from './Aulas'

type Falha = { titulo: string; erro: string }

export default function Trilhas() {
  const [dados, setDados] = useState<{ playlists: Playlist[]; aulas: AulaCompleta[] } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [fazendo, setFazendo] = useState<string | null>(null)
  const [passo, setPasso] = useState('')
  const [falhas, setFalhas] = useState<Record<string, Falha[]>>({})

  const carregar = useCallback(async () => { try { setDados(await carregarAulas()) } catch (e) { setErro((e as Error).message) } }, [])
  useEffect(() => { void carregar() }, [carregar])

  async function adicionar(t: Trilha) {
    setFazendo(t.id); setErro(null)
    const f: Falha[] = []
    try {
      const materiaId = await materiaPorNome(t.materia)
      const lista = aoAdicionar(t)
      for (const [i, pl] of lista.entries()) {
        setPasso(`${pl.titulo} (${i + 1} de ${lista.length})`)
        try { await cadastrarPlaylist(pl.youtubeId, { materiaId, trilha: t.id, ordem: i, titulo: pl.titulo }) }
        catch (e) { f.push({ titulo: pl.titulo, erro: (e as Error).message }) }
      }
    } catch (e) { setErro((e as Error).message) }
    setFalhas((x) => ({ ...x, [t.id]: f })); setFazendo(null); setPasso(''); await carregar()
  }

  if (!dados) return erro ? <Erro msg={erro} /> : <p className="text-slate-500">Carregando…</p>
  const doUsuario = new Map(dados.playlists.map((p) => [p.youtube_id, p]))

  return (
    <div className="space-y-5">
      <Titulo>Trilhas de estudo</Titulo>
      <p className="max-w-3xl text-sm text-slate-600">
        Playlists gratuitas do YouTube para o que cai em quase todo concurso. A escolha pesou o que o próprio YouTube mostra (aulas, visualizações e data da última atualização)
        e a reputação do canal; não é um teste de didática. Cada item mostra o motivo, e você pode adicionar outras playlists por link em <Link className="text-indigo-700 underline" to="/aulas">Aulas</Link>.
      </p>
      <Erro msg={erro} />
      {TRILHAS.map((t) => {
        const entram = aoAdicionar(t)
        const minhas = entram.map((p) => doUsuario.get(p.youtubeId))
        const completa = minhas.every(Boolean)
        const aulasPorPl = minhas.map((p) => (p ? dados.aulas.filter((a) => a.playlist_id === p.id) : []))
        const pr = progresso(aulasPorPl.flat()); const prox = completa ? proximaDaTrilha(aulasPorPl) : null
        return (
          <section key={t.id} className={`${cx.cartao} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h2 className="text-lg font-semibold">{t.nome}</h2><p className="text-sm text-slate-600">{t.descricao}</p></div>
              {completa
                ? <span className="text-sm text-green-700">✓ na sua conta</span>
                : <button className={cx.botao} disabled={!!fazendo} onClick={() => adicionar(t)}>{fazendo === t.id ? 'Adicionando…' : 'Adicionar trilha'}</button>}
            </div>
            {fazendo === t.id && <p className="text-sm text-slate-600">Lendo: {passo}</p>}
            {(falhas[t.id] ?? []).map((f) => <p key={f.titulo} role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Não consegui adicionar “{f.titulo}”: {f.erro} Toque em “Adicionar trilha” para tentar de novo.</p>)}
            {completa && (
              <div>
                <p className="text-sm">{pr.concluidas} de {pr.total} aulas ({pr.percentual}%)</p><Barra pct={pr.percentual} />
                {prox && <Link className={`${cx.botao} mt-2 inline-block`} to={`/aulas/${minhas[prox.playlist]!.id}/${prox.aula.id}`}>
                  {pr.concluidas || prox.aula.ultimo_acesso ? 'Continuar' : 'Começar'}: aula {prox.aula.posicao}{prox.aula.titulo ? ` – ${prox.aula.titulo}` : ''}</Link>}
              </div>
            )}
            <ul className="space-y-2">
              {t.playlists.map((p) => (
                <li key={p.youtubeId} className="rounded-md border border-slate-200 p-3 text-sm">
                  <p className="font-medium">
                    <a className="text-indigo-700 underline" href={`https://www.youtube.com/playlist?list=${p.youtubeId}`} target="_blank" rel="noreferrer">{p.titulo}</a>
                    <span className={`ml-2 rounded px-1.5 py-0.5 text-xs ${p.papel === 'principal' ? 'bg-indigo-100 text-indigo-800' : p.papel === 'complemento' ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-800'}`}>{p.papel}</span>
                  </p>
                  <p className="text-xs text-slate-500">{p.professor} · {p.aulas} aulas · {p.visualizacoes} visualizações · atualizada em {p.atualizada}</p>
                  <p className="mt-1 text-slate-700">{p.motivo}</p>
                  <p className="mt-1 text-xs text-slate-500">Fontes: {p.fontes.map((f, i) => <span key={f.url}>{i > 0 && ' · '}<a className="underline" href={f.url} target="_blank" rel="noreferrer" title={f.nota}>{new URL(f.url).hostname.replace('www.', '')}</a></span>)}</p>
                  {p.papel === 'alternativa' && <p className="mt-1 text-xs text-amber-800">Não entra na trilha: é uma opção. Para usá-la, adicione por link em Aulas.</p>}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
