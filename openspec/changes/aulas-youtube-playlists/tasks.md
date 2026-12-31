# Tasks

## 1. Banco

- [x] 1.1 Escrever `supabase/migrations/0003_aulas.sql` (`playlists` e `aulas` com `unique (user_id, youtube_id)`, `unique (playlist_id, video_id)`, `ponto_s >= 0`, FK composta para `materias` com `on delete set null (materia_id)`, cascata playlist → aulas, índice de último acesso, RLS e grants) e `supabase/tests/0003.test.ts` com PGlite; verificar que `npm test` passa cobrindo: playlist repetida recusada, vídeo repetido na mesma playlist recusado, `ponto_s` negativo recusado, exclusão da matéria mantendo a playlist sem matéria, exclusão da playlist apagando as aulas e isolamento por RLS entre dois usuários.
- [x] 1.2 Aplicar a migração no Supabase local (`npx supabase migration up`) e estender `scripts/rls-check.mjs` com as duas tabelas; verificar que `node --env-file=.env.local scripts/rls-check.mjs` passa e que o segundo usuário não vê nem altera playlists e aulas do primeiro.

## 2. Regras puras

- [x] 2.1 Implementar `src/lib/aulas.ts` com `extrairIdPlaylist`, `proximaAula`, `progresso`, `deveConcluir` e `situacao`, e `src/lib/aulas.test.ts`; verificar que `npm test` passa cobrindo: link completo, link de vídeo com `list=`, id puro e texto inválido; última aula em andamento como próxima, primeira não concluída quando nada foi iniciado, nada quando tudo está concluído; percentual arredondado para baixo; conclusão a partir de 90% e sem duração conhecida; e que reassistir uma concluída não a desfaz.

## 3. Player e leitura da playlist

- [x] 3.1 Implementar o carregamento único do script `iframe_api` e um componente de player em `src/lib/youtube.ts(x)` com início em um segundo informado, estados (tocando, pausado, fim, erro), `getCurrentTime`, `getDuration`, `seekTo` e limpeza ao sair da página; verificar abrindo um vídeo público no navegador, que ele começa no segundo pedido e que sair da página não deixa o intervalo ativo. Observação: em navegador automatizado o ponto de partida foi confirmado (o player abre posicionado no segundo salvo), mas a reprodução a partir de um ponto no meio do vídeo não foi possível de verificar (o YouTube não toca a partir de um deslocamento nesse ambiente); confirme assistindo no seu navegador.
- [x] 3.2 Implementar a leitura de uma playlist pelo player auxiliar (`getPlaylist`) e dos títulos por oEmbed em lotes pequenos, com título provisório "Aula N" quando falhar; verificar com uma playlist pública real que a ordem e a quantidade de vídeos batem com o YouTube e que uma playlist privada ou inexistente devolve o erro da spec sem gravar nada.

## 4. Telas de playlists

- [x] 4.1 Criar a página `/aulas` (lista de playlists com progresso, matéria, próxima aula e "Continuar") e o formulário de adicionar playlist por link, com as recusas da spec (link inválido, playlist repetida, playlist ilegível) e o item "Aulas" no menu; verificar no navegador, cadastrando uma playlist pública real e vendo as recusas.
- [x] 4.2 Criar a página `/aulas/:playlistId` (aulas na ordem com situação e ponto salvo, marcar e desmarcar conclusão, ligar à matéria, renomear, reordenar playlists, atualizar trazendo vídeos novos sem perder progresso, excluir com a confirmação que informa aulas e concluídas); verificar no navegador cada cenário da spec `playlists-aulas`, incluindo que excluir a matéria deixa a playlist sem matéria.

## 5. Assistir e retomar

- [x] 5.1 Criar a página `/aulas/:playlistId/:aulaId` com o player, aula anterior e próxima, título completado quando faltava, duração guardada, "recomeçar do início" e o aviso com link para o YouTube quando o vídeo não pode ser incorporado; verificar no navegador que a aula abre no ponto salvo, que anterior e próxima funcionam e que um vídeo indisponível mostra o aviso sem quebrar a página.
- [x] 5.2 Implementar o salvamento automático do ponto (a cada 10 s tocando, ao pausar, ao terminar, ao trocar de aula, em `visibilitychange` e em `pagehide`, só quando o ponto mudou) com aviso e nova tentativa em caso de falha, e a conclusão automática a partir de 90%; verificar com um roteiro de Playwright que assiste a um vídeo público, recarrega a página e confere que o ponto salvo está a poucos segundos do ponto em que parou, que a aula passa a concluída perto do fim e que, com a rede cortada, o aviso aparece.
- [x] 5.3 Adicionar o cartão "Continuar assistindo" no painel (última aula não concluída entre todas as playlists, com playlist, aula e ponto) e o botão "Continuar" na lista e na página da playlist, com "Começar pela aula 1" quando não há progresso; verificar no navegador os três cenários da spec (retomar no painel, aula com ponto salvo, sem progresso ainda) e que concluir uma aula move o "continuar" para a seguinte.

## 6. Trilhas curadas

- [x] 6.1 Montar `src/data/trilhas.ts` com as trilhas pesquisadas (por matéria, com professor, aulas, ano, motivo e fontes de cada playlist), `scripts/conferir-playlists.mjs` (confere cada link no YouTube) e `src/data/trilhas.test.ts`; verificar que `npm test` passa (sem `youtubeId` repetido, formato válido, motivo e fonte presentes) e que o script confirma que todas as playlists do catálogo existem.
- [x] 6.2 Criar a página `/trilhas` (catálogo por matéria com motivo e fontes, "Adicionar trilha", trilha já adicionada com progresso e "Continuar") que cria a matéria se faltar, cadastra as playlists na ordem sem duplicar as que o usuário já tem e avisa qual falhou; verificar no navegador os cenários da spec `trilhas-estudo`, incluindo playlist já cadastrada por link e playlist ilegível.

## 7. Do conteúdo às questões

- [x] 7.1 Adicionar "Resolver questões" na playlist e na aula, abrindo `Resolver` com a matéria da playlist já selecionada (aceitando a matéria pelo estado da rota) e, sem matéria, oferecer ligar a uma; verificar no navegador que a tela de resolução abre filtrada pela matéria certa e que o atalho não aparece em playlist sem matéria.

## 8. Fechamento

- [x] 8.1 Executar `npm test`, `npm run build`, `npm run lint`, `scripts/rls-check.mjs` e `openspec validate aulas-youtube-playlists --strict`, atualizar o `README.md` (seção de uso e contagem de testes) e fazer um passo completo no navegador com uma playlist real do usuário: cadastrar, assistir, fechar a aba, voltar pelo painel e resolver questões da matéria; verificar que tudo passa e que o passo completo funciona sem erros no console.
