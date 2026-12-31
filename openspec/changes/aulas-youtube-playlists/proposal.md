# Proposal

## Why

Quem estuda principalmente por videoaulas do YouTube perde o fio: abre a playlist, não lembra em que aula parou nem em que ponto dela, e o que assistiu fica fora da plataforma que guarda as horas, as questões e a evolução. Reunir as playlists de estudo na própria plataforma, lembrando a aula e o minuto exatos de cada uma, faz o usuário voltar ao ponto certo com um clique e liga o conteúdo assistido às questões da mesma matéria.

## What Changes

- **Trilhas curadas**: um catálogo, escolhido por pesquisa e conferido, de trilhas de estudo para o que cai em quase todo concurso (Língua Portuguesa, Matemática, Raciocínio Lógico, Direito Constitucional, Direito Administrativo, Informática e outras), cada uma com a playlist recomendada, o motivo da escolha e as fontes. Com um clique o usuário adiciona uma trilha à conta dele, e as playlists entram ligadas às matérias.
- Cadastro de **playlists** do YouTube pelo link, para as que o usuário quiser acrescentar por conta própria. A plataforma lê a lista de vídeos da playlist pelo player oficial incorporado (sem chave de API e sem servidor) e guarda as aulas na conta do usuário, na ordem da playlist.
- Cada playlist pode ser ligada a uma **matéria** do usuário. É essa ligação que leva do conteúdo às questões.
- **Assistir na plataforma**: o vídeo toca dentro do site, com o player oficial do YouTube incorporado. A plataforma salva sozinha o ponto em que o usuário está (aula e segundo) enquanto ele assiste, ao pausar e ao sair da página.
- **Continuar de onde parou**: um botão no painel e na página de cada playlist abre a última aula não concluída exatamente no segundo salvo.
- **Progresso**: aulas concluídas (automaticamente ao chegar perto do fim, ou à mão), percentual por playlist e a lista das playlists com a próxima aula.
- **Do conteúdo às questões**: da aula ou da playlist, um atalho abre a resolução de questões já filtrada pela matéria ligada.
- **Progresso por trilha**: percentual da trilha e a próxima aula dentro dela.
- Fora do escopo: baixar ou gravar vídeos, tocar playlists privadas, contar automaticamente o tempo assistido nas sessões de estudo e nas metas, anotações por minuto do vídeo, velocidade e legendas próprias, outras plataformas de vídeo e importação por chave da API do YouTube. Ficam para changes futuras.

**Premissas:** o vídeo continua hospedado no YouTube e só é exibido pelo player oficial incorporado, que o próprio YouTube permite. A plataforma guarda só o identificador, o título e o progresso, nunca o vídeo. Playlists públicas e não listadas funcionam, privadas não.

## Capabilities

### New Capabilities
- `playlists-aulas`: cadastro de playlists do YouTube, leitura das aulas, ligação com a matéria e organização da lista de aulas.
- `trilhas-estudo`: catálogo curado de trilhas, com o motivo e as fontes de cada playlist recomendada, e a adição de uma trilha à conta do usuário.
- `progresso-aulas`: reprodução na plataforma, ponto salvo por aula, retomada de onde parou, conclusão de aulas e atalho para as questões da matéria.

### Modified Capabilities
<!-- Nenhuma: as especificações do projeto estão na change mvp-plataforma-estudos e nada do que ela exige muda. -->

## Impact

- Catálogo de trilhas: um arquivo de dados versionado no repositório (não é tabela), mantido com as fontes de cada recomendação.
- Banco: duas tabelas novas (`playlists`, com o rótulo da trilha de origem, e `aulas`) com RLS por usuário, em uma nova migração. Nenhuma tabela existente muda.
- Front-end: páginas novas de playlists e de aula com o player, um cartão "Continuar assistindo" no painel e um item no menu. Carrega o script do player do YouTube (`youtube.com/iframe_api`) só nessas páginas.
- Dependências novas: nenhuma. Importador Python: não muda.
- Depende do acesso do navegador ao YouTube. Offline, a lista e o progresso continuam visíveis, mas o vídeo não toca.
