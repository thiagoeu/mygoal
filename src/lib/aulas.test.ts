import { describe, expect, it } from 'vitest'
import { proximaDaTrilha, deveConcluir, extrairIdPlaylist, formatarTempo, pontoInicial, progresso, proximaAula, situacao, type Aula } from './aulas'

const ID = 'PLbIfbWgGXCVxCbSGVU7bxk2j8s0wLz3q4'
const aula = (posicao: number, o: Partial<Aula> = {}): Aula => ({ id: `a${posicao}`, posicao, ponto_s: 0, duracao_s: 600, concluida: false, ultimo_acesso: null, ...o })

describe('extrairIdPlaylist', () => {
  it('aceita link da playlist, link de vídeo com list= e id puro', () => {
    expect(extrairIdPlaylist(`https://www.youtube.com/playlist?list=${ID}`)).toBe(ID)
    expect(extrairIdPlaylist(`https://www.youtube.com/watch?v=abc123&list=${ID}&index=4`)).toBe(ID)
    expect(extrairIdPlaylist(`youtube.com/playlist?list=${ID}`)).toBe(ID)
    expect(extrairIdPlaylist(`  ${ID} `)).toBe(ID)
  })
  it('recusa o que não é playlist', () => {
    expect(extrairIdPlaylist('')).toBeNull()
    expect(extrairIdPlaylist('minha playlist de português')).toBeNull()
    expect(extrairIdPlaylist('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(extrairIdPlaylist(`https://outro-site.com/x?list=${ID}`)).toBeNull()
    expect(extrairIdPlaylist('dQw4w9WgXcQ')).toBeNull() // id de vídeo, não de playlist
  })
})

describe('proximaAula', () => {
  it('é a última aula aberta que não foi concluída', () => {
    const aulas = [aula(1, { concluida: true, ultimo_acesso: '2025-01-01T10:00:00Z' }), aula(2, { ultimo_acesso: '2025-01-02T10:00:00Z', ponto_s: 100 }), aula(3, { ultimo_acesso: '2025-01-03T10:00:00Z', ponto_s: 20 })]
    expect(proximaAula(aulas)?.id).toBe('a3')
  })
  it('sem nada iniciado, é a primeira não concluída; tudo concluído, nenhuma', () => {
    expect(proximaAula([aula(2), aula(1)])?.id).toBe('a1')
    expect(proximaAula([aula(1, { concluida: true }), aula(2, { concluida: true })])).toBeNull()
    expect(proximaAula([])).toBeNull()
  })
  it('concluir a aula em andamento faz o "continuar" avançar', () => {
    const aulas = [aula(1, { ultimo_acesso: '2025-01-01T10:00:00Z' }), aula(2)]
    expect(proximaAula(aulas)?.id).toBe('a1')
    aulas[0].concluida = true
    expect(proximaAula(aulas)?.id).toBe('a2')
  })
})

describe('progresso, conclusão e situação', () => {
  it('arredonda o percentual para baixo', () => {
    expect(progresso([aula(1, { concluida: true }), aula(2), aula(3)])).toEqual({ concluidas: 1, total: 3, percentual: 33 })
    expect(progresso([])).toEqual({ concluidas: 0, total: 0, percentual: 0 })
  })
  it('conclui a partir de 90% e só com duração conhecida', () => {
    expect(deveConcluir(540, 600)).toBe(true)
    expect(deveConcluir(539, 600)).toBe(false)
    expect(deveConcluir(9999, null)).toBe(false)
  })
  it('situação da aula', () => {
    expect(situacao(aula(1))).toEqual({ tipo: 'nao_iniciada' })
    expect(situacao(aula(1, { ponto_s: 150, ultimo_acesso: 'x' }))).toEqual({ tipo: 'em_andamento', percentual: 25 })
    expect(situacao(aula(1, { ponto_s: 150, duracao_s: null, ultimo_acesso: 'x' }))).toEqual({ tipo: 'em_andamento', percentual: null })
    expect(situacao(aula(1, { concluida: true, ponto_s: 10 }))).toEqual({ tipo: 'concluida' })
  })
  it('reassistir uma aula concluída não a desfaz (a situação só depende do estado salvo)', () => {
    expect(situacao(aula(1, { concluida: true, ponto_s: 30, ultimo_acesso: 'x' })).tipo).toBe('concluida')
  })
  it('começa do início quando o ponto está a menos de 5 s do fim', () => {
    expect(pontoInicial({ ponto_s: 1390, duracao_s: 3600 })).toBe(1390)
    expect(pontoInicial({ ponto_s: 597, duracao_s: 600 })).toBe(0)
    expect(pontoInicial({ ponto_s: 12.7, duracao_s: null })).toBe(12)
  })
  it('formata o tempo', () => {
    expect(formatarTempo(83)).toBe('1:23')
    expect(formatarTempo(1390)).toBe('23:10')
    expect(formatarTempo(3725)).toBe('1:02:05')
  })
})

describe('proximaDaTrilha', () => {
  it('avança para a segunda playlist quando a primeira termina', () => {
    const p1 = [aula(1, { concluida: true }), aula(2, { concluida: true })]
    const p2 = [aula(1), aula(2)]
    expect(proximaDaTrilha([p1, p2])).toMatchObject({ playlist: 1, aula: { id: 'a1' } })
  })
  it('fica na primeira playlist enquanto houver aula pendente e devolve null ao acabar', () => {
    const p1 = [aula(1, { concluida: true }), aula(2, { ultimo_acesso: '2025-01-01T00:00:00Z' })]
    expect(proximaDaTrilha([p1, [aula(1)]])).toMatchObject({ playlist: 0, aula: { id: 'a2' } })
    expect(proximaDaTrilha([[aula(1, { concluida: true })]])).toBeNull()
  })
})
