/**
 * Catálogo de trilhas de estudo (conteúdo editorial, igual para todos os usuários).
 *
 * Como foi montado (pesquisa de 2026-12-31): nenhuma comunidade (Reddit, fóruns) publicou ranking legível de playlists,
 * então a escolha combina (1) o que o próprio YouTube mostra de cada playlist — aulas, visualizações e data da última
 * atualização, conferidos por `scripts/conferir-playlists.mjs` —, (2) a reputação do canal ou da instituição e (3) a data,
 * porque a legislação muda. É curadoria por critério objetivo, não um teste de qualidade didática: veja o `motivo` de cada
 * item e troque por outra playlist se a didática não combinar. Papéis: "principal" e "complemento" entram quando a trilha é
 * adicionada; "alternativa" só aparece no catálogo, como opção para quem preferir.
 */

export type Papel = 'principal' | 'complemento' | 'alternativa'

export type PlaylistCatalogo = {
  youtubeId: string
  /** Título exato no YouTube (o script de conferência avisa se mudar). */
  titulo: string
  professor: string
  /** Aulas e visualizações na data da conferência. */
  aulas: number
  visualizacoes: string
  /** Última atualização informada pelo YouTube. */
  atualizada: string
  papel: Papel
  motivo: string
  /** De onde vem a informação (URL e o que ela confirma). */
  fontes: { url: string; nota: string }[]
}

export type Trilha = {
  id: string
  nome: string
  /** Matéria do usuário à qual as playlists são ligadas (criada se não existir). */
  materia: string
  descricao: string
  playlists: PlaylistCatalogo[]
}

export const CONFERIDO_EM = '2026-12-31'

const yt = (id: string) => ({ url: `https://www.youtube.com/playlist?list=${id}`, nota: `Página da playlist no YouTube, conferida em ${CONFERIDO_EM}.` })

export const TRILHAS: Trilha[] = [
  {
    id: 'portugues',
    nome: 'Língua Portuguesa',
    materia: 'Língua Portuguesa',
    descricao: 'Gramática e interpretação: o que mais cai em qualquer concurso, em qualquer banca.',
    playlists: [
      {
        youtubeId: 'PLqi5bgh891Mg6msNmqgecK2BrwSAiZoD3', titulo: 'Português Básico', professor: 'Andresan Cursos e Concursos',
        aulas: 46, visualizacoes: '970 mil', atualizada: '19 de dez. de 2026', papel: 'principal',
        motivo: 'Curso do zero com 46 aulas, a mais vista e a mais recente entre as playlists de português básico para concurso que apareceram na busca.',
        fontes: [yt('PLqi5bgh891Mg6msNmqgecK2BrwSAiZoD3')],
      },
      {
        youtubeId: 'PLlvZlKOiyoz3pW1GhVDm9rfKqoVbSeb4r', titulo: 'Interpretação de Texto - Prof. Wilson Rochenbach', professor: 'Prof. Wilson Rochenbach',
        aulas: 9, visualizacoes: '153 mil', atualizada: '11 de dez. de 2017', papel: 'complemento',
        motivo: 'Interpretação de texto é a maior fatia da prova de português e tem pouca teoria nova; 9 aulas objetivas. Gravada em 2017, mas o assunto não muda com a legislação.',
        fontes: [yt('PLlvZlKOiyoz3pW1GhVDm9rfKqoVbSeb4r')],
      },
      {
        youtubeId: 'PLMCa8UXogbF8pn2tYFGUFX46FPsTORl6M', titulo: 'Curso Completo de  Português para Concursos Públicos', professor: 'Claudiney Silva',
        aulas: 17, visualizacoes: '347 mil', atualizada: '18 de fev. de 2025', papel: 'alternativa',
        motivo: 'Opção mais curta (17 aulas) se o curso principal for longo demais.',
        fontes: [yt('PLMCa8UXogbF8pn2tYFGUFX46FPsTORl6M')],
      },
    ],
  },
  {
    id: 'redacao-oficial',
    nome: 'Redação Oficial',
    materia: 'Redação Oficial',
    descricao: 'Manual de Redação da Presidência da República: ofícios, memorandos, pronomes de tratamento. Cai muito em prova de nível médio.',
    playlists: [
      {
        youtubeId: 'PLUEG18fygJNIxUsnx5YnkGtKIyRJWsLh-', titulo: 'REDAÇÃO OFICIAL para CONCURSOS', professor: 'JUS POLIS',
        aulas: 19, visualizacoes: '140 mil', atualizada: '30 de set. de 2026', papel: 'principal',
        motivo: 'A mais recente e a mais completa (19 aulas) entre as de redação oficial; também citada por uma curadoria de cursos gratuitos (Diário do Pará, 22/08/2026). O canal vende curso, então é vitrine: use só as aulas.',
        fontes: [
          yt('PLUEG18fygJNIxUsnx5YnkGtKIyRJWsLh-'),
          { url: 'https://diariodopara.com.br/concursos-e-empregos/quer-estudar-para-concurso-sem-gastar-veja-29-cursos-completos-e-gratuitos-no-youtube/', nota: 'Lista "Redação Oficial - Jus Polis" entre 29 cursos gratuitos; curadoria de uma pessoa.' },
        ],
      },
    ],
  },
  {
    id: 'matematica',
    nome: 'Matemática',
    materia: 'Matemática',
    descricao: 'Da base (frações, operações) ao que cai: proporção, porcentagem, conjuntos, juros e combinatória.',
    playlists: [
      {
        youtubeId: 'PLTPg64KdGgYhYpS5nXdFgdqEZDOS5lARB', titulo: 'Matemática Básica - 2026 (Curso Completo)', professor: 'Professor Ferretto',
        aulas: 32, visualizacoes: '12,7 milhões', atualizada: '13 de jan. de 2026', papel: 'principal',
        motivo: 'Base do zero (operações, MMC/MDC, frações, potência, fatoração) por um dos canais de matemática mais vistos do país, regravada em 2026. Não cobre porcentagem, regra de três nem juros: por isso as playlists seguintes.',
        fontes: [yt('PLTPg64KdGgYhYpS5nXdFgdqEZDOS5lARB'), { url: 'https://videohighlight.com/v/e78_5WIssSU', nota: 'Descrição da aula 1: curso completo para ENEM, vestibular, concursos e escola.' }],
      },
      {
        youtubeId: 'PL83s8LGM84J6WJEehPWCg3svyNm_ZaJ_P', titulo: 'PROPORCIONALIDADE: Razão, Proporção, Regra de Três, Porcentagem', professor: 'Matemática Rio com Prof. Rafael Procopio',
        aulas: 17, visualizacoes: '233 mil', atualizada: '13 de out. de 2025', papel: 'complemento',
        motivo: 'Razão, proporção e regra de três: o assunto de matemática que mais cai em concurso de nível médio.',
        fontes: [yt('PL83s8LGM84J6WJEehPWCg3svyNm_ZaJ_P')],
      },
      {
        youtubeId: 'PLGyv8aUrOlzDEaVkLuw5s41OpbydcFnCG', titulo: 'PORCENTAGEM MATEMÁTICA ✅', professor: 'Gis com Giz',
        aulas: 14, visualizacoes: '1,1 milhão', atualizada: '11 de mai. de 2026', papel: 'complemento',
        motivo: 'Porcentagem em 14 aulas, com 1,1 milhão de visualizações, atualizada em 2026.',
        fontes: [yt('PLGyv8aUrOlzDEaVkLuw5s41OpbydcFnCG')],
      },
      {
        youtubeId: 'PLTPg64KdGgYgTXWPsURDnPBd7GUwPVBLx', titulo: 'Conjuntos (Curso Completo)', professor: 'Professor Ferretto',
        aulas: 7, visualizacoes: '1,8 milhão', atualizada: '7 de set. de 2016', papel: 'complemento',
        motivo: 'Teoria dos conjuntos e diagramas, em 7 aulas, do mesmo professor da base.',
        fontes: [yt('PLTPg64KdGgYgTXWPsURDnPBd7GUwPVBLx')],
      },
      {
        youtubeId: 'PLSkeYJRHX0Yl2ZWlnNcEwss7HnSlDFHdv', titulo: 'Matemática Financeira Concurso Banco do Brasil 2027 - Curso Completo com prof. Renan Duarte 🚀', professor: 'Retorno Interno - Com Renan Duarte',
        aulas: 10, visualizacoes: '116 mil', atualizada: '7 de set. de 2026', papel: 'complemento',
        motivo: 'Juros simples e compostos em 10 aulas, recente. O título cita o Banco do Brasil, mas o conteúdo é o de qualquer prova.',
        fontes: [yt('PLSkeYJRHX0Yl2ZWlnNcEwss7HnSlDFHdv')],
      },
      {
        youtubeId: 'PL-LPJn0YTIEGvQsNqNbLt2FZ92QKOy9SJ', titulo: 'Análise Combinatória e Probabilidade', professor: 'Matemática no Papel',
        aulas: 40, visualizacoes: '779 mil', atualizada: '9 de abr. de 2024', papel: 'complemento',
        motivo: 'Combinatória e probabilidade em 40 aulas. É o assunto mais difícil: deixe para o fim da trilha e pule se o edital não pedir.',
        fontes: [yt('PL-LPJn0YTIEGvQsNqNbLt2FZ92QKOy9SJ')],
      },
    ],
  },
  {
    id: 'raciocinio-logico',
    nome: 'Raciocínio Lógico',
    materia: 'Raciocínio Lógico',
    descricao: 'Proposições, tabela-verdade, equivalências, negações, diagramas e argumentação.',
    playlists: [
      {
        youtubeId: 'PLmaJzHp7KxC7SH3JbPZ6LPX4Cj2gk_VEB', titulo: 'Curso de Raciocínio Lógico Completo', professor: 'Joselias Silva',
        aulas: 136, visualizacoes: '534 mil', atualizada: '29 de mar. de 2025', papel: 'principal',
        motivo: 'O curso completo de raciocínio lógico mais extenso e mais visto que apareceu (136 aulas, 534 mil visualizações). É longo: o edital do seu concurso diz o que pode pular.',
        fontes: [yt('PLmaJzHp7KxC7SH3JbPZ6LPX4Cj2gk_VEB')],
      },
      {
        youtubeId: 'PL4sBa83-9latNdfnyKuQqDyjloJkkHZL4', titulo: 'Raciocínio Lógico para Concursos Públicos', professor: 'Felippe Loureiro',
        aulas: 92, visualizacoes: 'poucas (playlist nova)', atualizada: '27 de out. de 2026', papel: 'alternativa',
        motivo: 'Felippe Loureiro é um dos professores de raciocínio lógico com mais inscritos (cerca de 1 milhão), e esta playlist é de 2026. Tem poucas visualizações por ser nova; serve de alternativa se a didática do principal não agradar.',
        fontes: [yt('PL4sBa83-9latNdfnyKuQqDyjloJkkHZL4'), { url: 'https://vidiq.com/youtube-stats/channel/UCMcncIoKuRsv8H8mxYSjUmg', nota: 'Estatísticas do canal: cerca de 1 milhão de inscritos.' }],
      },
    ],
  },
  {
    id: 'direito-constitucional',
    nome: 'Direito Constitucional',
    materia: 'Direito Constitucional',
    descricao: 'Princípios, direitos e garantias fundamentais, organização do Estado e dos Poderes.',
    playlists: [
      {
        youtubeId: 'PLdarqF3CDzWHWQ93rc0MvJ4BYUxTXqab7', titulo: 'Curso de Direito Constitucional', professor: 'Direito Em Tela',
        aulas: 30, visualizacoes: '991 mil', atualizada: '25 de out. de 2022', papel: 'principal',
        motivo: 'A mais vista (991 mil) com 30 aulas objetivas, e o canal foi citado em um portal educacional (2019). Gravada em 2022: confira alterações recentes (emendas) no edital.',
        fontes: [yt('PLdarqF3CDzWHWQ93rc0MvJ4BYUxTXqab7'), { url: 'https://www.educamaisbrasil.com.br/educacao/noticias/5-canais-do-youtube-para-estudar-direito-para-concurso', nota: 'Cita o canal Direito em Tela (blog, 02/08/2019; não é recomendação desta playlist).' }],
      },
      {
        youtubeId: 'PLBkozukn4cGUv5KpSOOmIK2ocE64em7N3', titulo: 'Curso completo de Direito Constitucional 2025', professor: 'Adriane Fauth',
        aulas: 26, visualizacoes: '21 mil', atualizada: '8 de dez. de 2025', papel: 'alternativa',
        motivo: 'A mais atual (2025, 26 aulas), com poucas visualizações. Opção para quem quer a legislação mais recente.',
        fontes: [yt('PLBkozukn4cGUv5KpSOOmIK2ocE64em7N3')],
      },
    ],
  },
  {
    id: 'direito-administrativo',
    nome: 'Direito Administrativo',
    materia: 'Direito Administrativo',
    descricao: 'Princípios, atos, poderes, servidores (Lei 8.112) e licitações (Lei 14.133/2021).',
    playlists: [
      {
        youtubeId: 'PLbQeIXJbBuGIaA2PdmfyjrIUqhZtDVL2E', titulo: 'Direito Administrativo - Curso Sequencial (Eduardo Tanaka e Emerson Bruno)', professor: 'Prof. Eduardo Tanaka',
        aulas: 284, visualizacoes: '3,4 milhões', atualizada: '5 de jan. de 2025', papel: 'principal',
        motivo: 'O curso completo gratuito de administrativo mais visto que apareceu (284 aulas, 3,4 milhões de visualizações). É muito longo: siga a ordem do seu edital. Boa parte é anterior à Lei 14.133/2021, por isso a playlist de licitações abaixo.',
        fontes: [yt('PLbQeIXJbBuGIaA2PdmfyjrIUqhZtDVL2E'), { url: 'https://cursa.app/pt/curso-gratuito/direito-administrativo-dcaa', nota: 'Agregador que espelha o curso (174 aulas em 17 módulos na cópia dele).' }],
      },
      {
        youtubeId: 'PLysoTmRxzFnWAMXzxK884iafsvvIpEbQp', titulo: 'Nova Lei de Licitações e Contratos - Lei 14.133/2021', professor: 'Escola da Câmara (Câmara dos Deputados)',
        aulas: 26, visualizacoes: 'poucas', atualizada: '2 de jun. de 2022', papel: 'complemento',
        motivo: 'Fonte oficial: playlist da Escola da Câmara dos Deputados sobre a nova lei de licitações, em 11 módulos. Não é focada em prova, mas é a fonte mais segura para o conteúdo da lei.',
        fontes: [yt('PLysoTmRxzFnWAMXzxK884iafsvvIpEbQp'), { url: 'https://www2.camara.leg.br/a-camara/programas-institucionais/noticias/camara-disponibiliza-playlist-sobre-a-nova-lei-de-licitacoes-e-contratos-administrativos', nota: 'Notícia oficial da Câmara que divulga a playlist (26 aulas, 11 módulos).' }],
      },
      {
        youtubeId: 'PLjy4a2nOjAEaCRl-O2wj2DvH80oo2PbYc', titulo: 'Série: Lei 8112 Esquematizada', professor: 'Prof. Herbert Almeida',
        aulas: 15, visualizacoes: '275 mil', atualizada: '28 de out. de 2022', papel: 'complemento',
        motivo: 'Estatuto dos servidores federais em 15 aulas esquematizadas, focadas no que mais cai. Cai em quase todo concurso federal, incluindo o INSS.',
        fontes: [yt('PLjy4a2nOjAEaCRl-O2wj2DvH80oo2PbYc')],
      },
      {
        youtubeId: 'PLO3hBdfBc4pETfgR6E9GeqF04fUZaVL_u', titulo: 'Direito Administrativo completo para concurso', professor: 'Professor Alê',
        aulas: 36, visualizacoes: '370 mil', atualizada: '19 de set. de 2021', papel: 'alternativa',
        motivo: 'Versão bem mais curta (36 aulas) se o curso sequencial for longo demais.',
        fontes: [yt('PLO3hBdfBc4pETfgR6E9GeqF04fUZaVL_u')],
      },
    ],
  },
  {
    id: 'informatica',
    nome: 'Informática',
    materia: 'Informática',
    descricao: 'Windows, Word, Excel, internet e segurança da informação.',
    playlists: [
      {
        youtubeId: 'PLKaxXxugagVuItXhPT4A50A9ct4b1MTi8', titulo: 'Informática para concursos 2026', professor: 'Rodrigo Schaeffer',
        aulas: 38, visualizacoes: '76 mil', atualizada: '2 de dez. de 2026', papel: 'principal',
        motivo: 'A mais atual (dez/2026, 38 aulas). Informática envelhece rápido (versões do Windows e do Office), então a data pesou mais que as visualizações.',
        fontes: [yt('PLKaxXxugagVuItXhPT4A50A9ct4b1MTi8')],
      },
      {
        youtubeId: 'PL70rxKg7qWNXFurIGfLdUQ7zTlSMi3fe1', titulo: 'Curso Completo de Informática - Prof. Emannuelle Gouveia', professor: 'Estratégia Concursos',
        aulas: 129, visualizacoes: '53 mil', atualizada: '14 de dez. de 2026', papel: 'alternativa',
        motivo: 'Curso longo (129 aulas) de uma escola grande, atualizado em dez/2026. Use se quiser aprofundar além do principal.',
        fontes: [yt('PL70rxKg7qWNXFurIGfLdUQ7zTlSMi3fe1')],
      },
    ],
  },
  {
    id: 'previdenciario',
    nome: 'Direito Previdenciário (INSS)',
    materia: 'Direito Previdenciário e Seguridade Social',
    descricao: 'Seguridade social, Leis 8.212 e 8.213, benefícios e a reforma da previdência. O núcleo da prova do INSS.',
    playlists: [
      {
        youtubeId: 'PLbQeIXJbBuGInjNk7tdUG6EiA3rDGVuBE', titulo: 'Seguridade Social 2024 (Direito Previdenciário) INSS 2024 - Receita Federal 2024 - ATUALIZADO 2024', professor: 'Prof. Eduardo Tanaka',
        aulas: 236, visualizacoes: '6,9 milhões', atualizada: '27 de set. de 2024', papel: 'principal',
        motivo: 'O curso gratuito de previdenciário mais visto que apareceu (236 aulas, 6,9 milhões), atualizado em 2024 (já depois da reforma da previdência). Muito longo: vá pelos tópicos do edital do INSS.',
        fontes: [yt('PLbQeIXJbBuGInjNk7tdUG6EiA3rDGVuBE')],
      },
      {
        youtubeId: 'PLZIcuMePV18x2_P2cGGrIsKbbtIeP_hD_', titulo: 'Concurso INSS: Curso Gratuito - Direito Previdenciário!', professor: 'Gran Cursos Online',
        aulas: 25, visualizacoes: '84 mil', atualizada: '17 de abr. de 2026', papel: 'complemento',
        motivo: 'Curso curto (25 aulas) focado no concurso do INSS, de 2026, para revisar. É vitrine do curso pago do Gran.',
        fontes: [yt('PLZIcuMePV18x2_P2cGGrIsKbbtIeP_hD_')],
      },
    ],
  },
  {
    id: 'etica-servico-publico',
    nome: 'Ética no Serviço Público',
    materia: 'Ética no Serviço Público',
    descricao: 'Código de Ética do Servidor (Decreto 1.171/94): cobrado em quase todo concurso federal, com poucas aulas.',
    playlists: [
      {
        youtubeId: 'PLXqf3ZuLeWkPIciaxfQ2C6hLuk6lji9vh', titulo: 'ÉTICA  - DECRETO 1.171/94', professor: 'zero duvidis',
        aulas: 12, visualizacoes: '81 mil', atualizada: '5 de out. de 2023', papel: 'principal',
        motivo: 'A de maior audiência (81 mil) entre as playlists de Decreto 1.171 achadas, com 12 aulas curtas.',
        fontes: [yt('PLXqf3ZuLeWkPIciaxfQ2C6hLuk6lji9vh')],
      },
    ],
  },
  {
    id: 'administracao-publica',
    nome: 'Noções de Administração Pública',
    materia: 'Administração Pública',
    descricao: 'Princípios, modelos de gestão (burocrático, gerencial), governança e organização da administração.',
    playlists: [
      {
        youtubeId: 'PLf8SnkouFmb1ik-26fPRabCIu9NIF78qY', titulo: 'Curso GRATUITO de Noções de Administração Pública - Concurso PCDF ADMINISTRATIVO', professor: 'Direção Concursos',
        aulas: 13, visualizacoes: '89 mil', atualizada: '1 de fev. de 2026', papel: 'principal',
        motivo: 'Curso curto (13 aulas), de 2026, de um canal grande de concursos. O título cita o PCDF, mas o conteúdo é geral.',
        fontes: [yt('PLf8SnkouFmb1ik-26fPRabCIu9NIF78qY')],
      },
    ],
  },
]

/** Playlists que entram quando a trilha é adicionada, na ordem de estudo. */
export const aoAdicionar = (t: Trilha) => t.playlists.filter((p) => p.papel !== 'alternativa')
