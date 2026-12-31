# Design

## Context

O front-end é uma SPA React que fala direto com o Supabase (RLS por usuário, sem servidor próprio). As tabelas seguem o padrão `user_id default auth.uid()`, `unique (id, user_id)` e chaves estrangeiras compostas `(x_id, user_id)`; a migração mais recente é `0002_questoes.sql`. A resolução de questões (`Resolver.tsx`) já monta listas por filtros, incluindo a matéria. A motivação e o escopo estão em `proposal.md` e o comportamento em `specs/`. Restrições: nenhuma chave de API nova, nenhum servidor, nenhuma dependência nova de pacote, e a chave `service_role` continua proibida.

## Goals / Non-Goals

**Goals:**
- Cadastrar uma playlist só com o link, sem chave da API do YouTube.
- Perder no máximo alguns segundos de progresso ao fechar a página, e retomar no segundo salvo.
- Manter a regra de "continuar" e de percentual em funções puras, testadas, como as estatísticas.

**Non-Goals:**
- Mostrar vídeos privados ou contornar restrições do YouTube.
- Somar o tempo assistido às sessões de estudo e às metas (decisão adiada, ver Open Questions).
- Sincronizar progresso em tempo real entre dois aparelhos abertos ao mesmo tempo.

## Decisions

### Player e leitura da playlist: IFrame Player API, sem chave

Usa o script oficial `https://www.youtube.com/iframe_api` (carregado só nas páginas de playlist e aula) e o player incorporado. A lista de vídeos vem de um player auxiliar (invisível) criado com `listType: 'playlist'` e `list: <id>`: quando ele fica pronto, `getPlaylist()` devolve os identificadores dos vídeos na ordem, e `getVideoData()` dá o título do vídeo carregado. Os títulos das demais aulas vêm do endpoint oEmbed do YouTube (`youtube.com/oembed?url=...&format=json`), uma chamada por vídeo, em lotes pequenos. A duração vem do player (`getDuration()`) quando a aula é aberta e é guardada na aula.

Alternativas: **YouTube Data API v3** (`playlistItems`) é a forma completa e traz título e duração de uma vez, mas exige chave e cota, e a chave ficaria no navegador ou em um servidor; adiada para uma change futura, caso o `getPlaylist()` limite a playlist. **Feed RSS** (`feeds/videos.xml`) traz só os 15 vídeos mais recentes e é bloqueado por CORS no navegador. **Colar a lista de links** é o plano B quando a leitura falhar.

Se o oEmbed falhar para um vídeo, a aula fica "Aula N" e o título é completado quando o vídeo abre no player (`getVideoData().title`).

### Modelo de dados (`supabase/migrations/0003_aulas.sql`)

- **`playlists`**: `id`, `user_id`, `youtube_id text not null`, `titulo text not null`, `materia_id uuid`, `trilha text` (id da trilha do catálogo, nulo se cadastrada por link), `ordem int not null default 0`, `created_at`. `unique (user_id, youtube_id)`, que implementa a playlist repetida. FK composta para `materias` com `on delete set null (materia_id)`, para a playlist sobreviver à matéria excluída.
- **`aulas`**: `id`, `user_id`, `playlist_id`, `video_id text not null`, `titulo text`, `posicao int not null`, `duracao_s int`, `ponto_s int not null default 0 check (ponto_s >= 0)`, `concluida boolean not null default false`, `ultimo_acesso timestamptz`, `created_at`. `unique (playlist_id, video_id)`. FK composta para `playlists` com `on delete cascade`. Índice em `(user_id, ultimo_acesso desc)` para achar a última aula em andamento.
- RLS: política `for all` pelo dono em cada tabela, mais grants para `authenticated`, como nas outras tabelas. Nenhuma função nova no banco.

O progresso mora na própria linha da aula (um ponto por aula, sobrescrito), e não em uma tabela de eventos: a necessidade é "onde parei", não o histórico de visualizações. O histórico de tempo assistido, se vier, será outra tabela.

### Salvar o ponto

Um intervalo de 10 s enquanto o estado do player é "tocando" grava `ponto_s` (arredondado) e `ultimo_acesso`, e o mesmo ocorre ao pausar, ao terminar, ao trocar de aula, no `visibilitychange` para "oculta" e no `pagehide`. Só grava se o ponto mudou. O `UPDATE` é um só e idempotente, então requisições fora de ordem se resolvem pelo valor mais recente enviado (o cliente descarta respostas antigas). Se a gravação falhar, o cliente avisa e tenta na próxima janela de 10 s. No `pagehide` a requisição é disparada sem esperar resposta, então até 10 s de progresso podem se perder (aceito, ver Riscos).

Retomada: ao abrir a aula, o player é criado com `start: ponto_s`. Se o ponto estiver a menos de 5 s do fim ou a aula estiver concluída e o usuário vier de "reassistir", começa do zero. "Recomeçar do início" chama `seekTo(0)`.

### Regras puras (`src/lib/aulas.ts`, testadas com Vitest)

- `proximaAula(aulas)`: a aula com `ultimo_acesso` mais recente que não está concluída, senão a primeira não concluída na ordem, senão nada. Concluir uma aula faz "continuar" avançar porque a concluída deixa de ser candidata.
- `progresso(aulas)`: `{concluidas, total, percentual}` com o percentual arredondado para baixo.
- `deveConcluir(ponto, duracao)`: verdadeiro a partir de 90% da duração conhecida.
- `situacao(aula)`: não iniciada, em andamento (com percentual) ou concluída.
- `extrairIdPlaylist(texto)`: aceita URL completa, URL de vídeo com `list=` e o id puro; devolve `null` para o resto.

Concluída é um estado persistente: reassistir não o desfaz, e só o desmarcar manual desfaz. O ponto salvo é mantido ao desmarcar.

### Catálogo de trilhas (`src/data/trilhas.ts`)

O catálogo é um arquivo de dados tipado, versionado no repositório, e não uma tabela: é conteúdo editorial igual para todos, muda por commit e não precisa de RLS. Cada trilha tem `id`, `nome`, `materia` e `playlists[]`, e cada playlist tem `youtubeId`, `titulo`, `professor`, `aulas`, `anoAprox`, `motivo` e `fontes[]` (URL e o que a fonte diz). Um teste do Vitest garante que não há `youtubeId` repetido, que todo item tem motivo e ao menos uma fonte e que o formato do id é válido. Os links foram conferidos no YouTube (oEmbed) antes de entrar; um script manual (`scripts/conferir-playlists.mjs`) repete a conferência quando o catálogo mudar, porque playlists podem ser removidas pelo autor.

Adicionar uma trilha reaproveita o cadastro de playlist (leitura pelo player, aulas, matéria): cria a matéria por nome sem diferenciar maiúsculas se faltar, cadastra cada playlist ainda não existente em sequência (uma por vez, para não sobrecarregar o player) e grava o rótulo da trilha em `playlists.trilha` (texto, o `id` da trilha do catálogo) e a ordem dentro dela em `playlists.ordem`. O progresso da trilha é calculado só no cliente, agrupando as playlists do usuário pelo rótulo. Uma playlist que o usuário já tinha por link recebe o rótulo da trilha em vez de ser duplicada.

### Telas

- **`/trilhas`**: catálogo por matéria, com motivo e fontes de cada playlist, botão "Adicionar trilha" e, nas já adicionadas, o progresso e "Continuar". É também a tela inicial de `/aulas` quando o usuário ainda não tem playlists.
- **`/aulas`**: lista de playlists com progresso (`12 de 40, 30%`), matéria ligada, próxima aula e "Continuar"; botão "Adicionar playlist".
- **`/aulas/:playlistId`**: aulas na ordem, com situação, ponto salvo e marcar/desmarcar; ligar matéria; atualizar; renomear; excluir com confirmação; "Resolver questões" quando há matéria.
- **`/aulas/:playlistId/:aulaId`**: player, anterior/próxima, concluir, recomeçar, "Resolver questões".
- **Painel**: cartão "Continuar assistindo" com a última aula não concluída entre todas as playlists.
- **Resolver questões**: a tela aceita a matéria vinda do atalho (por estado da rota, no mesmo padrão em que a Revisão do dia já passa os ids).

Exclusão de playlist: a contagem de aulas e concluídas para a confirmação vem de uma leitura antes de apagar, como a exclusão de matérias já faz.

### Testes

Vitest para as regras puras; PGlite para a migração (RLS entre dois usuários, `unique`, `set null` ao excluir a matéria, `cascade` ao excluir a playlist); roteiro de fumaça com Playwright contra o YouTube real (cadastrar uma playlist pública, tocar, recarregar e conferir o ponto), que depende de rede e fica fora do `npm test`.

## Risks / Trade-offs

- [Uma playlist do catálogo pode ser apagada ou mudar de conteúdo pelo autor] → Conferência por script antes de cada mudança do catálogo, aviso de "playlist ilegível" ao adicionar e possibilidade de trocar por outra no catálogo sem afetar o progresso de quem já adicionou.
- [A curadoria reflete as fontes consultadas na data da pesquisa, não uma medida objetiva de qualidade] → Cada item mostra suas fontes e o motivo, para o usuário julgar e trocar.
- [`getPlaylist()` pode devolver só parte das playlists muito grandes ou falhar em algumas] → Validar com as playlists reais do usuário no início da implementação; se falhar, usar o plano B de colar links e deixar a Data API como change futura.
- [Políticas do YouTube mudam ou vídeos ficam sem permissão de incorporação] → Mensagem clara e link para abrir no YouTube; o progresso das demais aulas não é afetado.
- [Até 10 s de progresso se perdem ao fechar a aba de repente] → Gravação em pausa, em `visibilitychange` e em `pagehide`; a perda máxima é pequena e documentada.
- [Dois aparelhos abertos ao mesmo tempo sobrescrevem o ponto um do outro] → Vale o último gravado; aceito, é uso de uma pessoa só.
- [O oEmbed pode bloquear por CORS ou limitar muitas chamadas seguidas] → Falha tolerada com "Aula N" e título completado ao abrir; chamadas em lotes pequenos.
- [A duração só é conhecida depois que a aula é aberta] → Sem duração, a conclusão automática usa o evento de fim do vídeo; o percentual de aula em andamento aparece só quando há duração.
- [O script de terceiros do YouTube roda no site] → Carregado só nas páginas de aulas e sem enviar nenhum dado do usuário a ele além do que o player oficial já usa.

## Migration Plan

Nova migração aditiva `0003_aulas.sql`; não altera nem remove nada existente. Rollback: remover o front-end novo e fazer `drop table aulas, playlists`. Nenhum dado existente é afetado.

## Open Questions

- Somar o tempo assistido às sessões de estudo e às metas de minutos? Pode ser decidido depois sem mudar o modelo: basta uma tabela de tempo assistido por dia.
