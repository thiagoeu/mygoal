# Spec Delta

## Purpose

Permite assistir às aulas dentro da plataforma e guarda, para cada aula, o ponto em que o usuário parou, para que ele volte exatamente ao mesmo lugar. Mostra o progresso de cada playlist e leva do conteúdo às questões da matéria.

## ADDED Requirements

### Requirement: Reprodução na plataforma
O sistema SHALL tocar a aula dentro da página, usando o player oficial incorporado do YouTube, e permitir ir para a aula anterior e para a próxima da mesma playlist. O sistema MUST NOT baixar nem armazenar o vídeo.

#### Scenario: Abrir uma aula
- **WHEN** o usuário abre uma aula da playlist
- **THEN** o vídeo toca na própria página, com título e posição da aula na playlist

#### Scenario: Próxima aula
- **WHEN** o usuário aciona "próxima aula" durante a aula 7 de uma playlist de 40
- **THEN** a aula 8 abre no início

#### Scenario: Vídeo indisponível
- **WHEN** o vídeo foi removido ou não permite exibição incorporada
- **THEN** o sistema avisa o problema e oferece abrir o vídeo no YouTube, sem perder o progresso das demais aulas

### Requirement: Ponto salvo automaticamente
Enquanto o usuário assiste, o sistema SHALL salvar sozinho o ponto da aula (segundo atual), em intervalos curtos, ao pausar, ao trocar de aula e ao sair da página. O usuário MUST NOT precisar acionar nenhum botão para salvar. Se o ponto não puder ser salvo, o sistema MUST avisar.

#### Scenario: Fechar no meio da aula
- **WHEN** o usuário assiste até 23min10s da aula 7 e fecha o navegador
- **THEN** o ponto salvo dessa aula fica próximo de 23min10s, com diferença de poucos segundos

#### Scenario: Pausar
- **WHEN** o usuário pausa o vídeo
- **THEN** o ponto salvo passa a ser o do momento da pausa

#### Scenario: Falha ao salvar
- **WHEN** o sistema não consegue salvar o ponto (por exemplo, sem conexão)
- **THEN** avisa que o progresso não foi salvo e tenta de novo

### Requirement: Continuar de onde parou
O sistema SHALL oferecer "Continuar" que abre a aula assistida por último que ainda não foi concluída, no segundo salvo. Se o usuário abrir uma aula com ponto salvo, ela MUST começar nesse ponto e não do início, e o sistema MUST oferecer recomeçar do início.

#### Scenario: Retomar no painel
- **WHEN** o usuário abre o painel e a última aula dele foi a 7, parada em 23min10s
- **THEN** o painel mostra "Continuar" com a playlist, a aula 7 e o ponto 23:10, e um clique abre a aula 7 tocando a partir desse ponto

#### Scenario: Aula com ponto salvo
- **WHEN** o usuário abre a aula 7 que tem ponto salvo em 23min10s
- **THEN** o vídeo começa em 23min10s e há uma opção de recomeçar do início

#### Scenario: Sem progresso ainda
- **WHEN** o usuário nunca assistiu a nenhuma aula
- **THEN** o painel não mostra "Continuar" e a playlist oferece "Começar pela aula 1"

### Requirement: Conclusão de aulas
O sistema SHALL marcar uma aula como concluída automaticamente quando o usuário chega perto do fim dela (a partir de 90% da duração) e SHALL permitir marcar e desmarcar a conclusão à mão. Ao concluir uma aula, "continuar" MUST passar para a próxima aula não concluída da playlist.

#### Scenario: Concluir ao terminar
- **WHEN** o usuário assiste a aula 7 até 95% da duração
- **THEN** a aula 7 fica concluída e "continuar" aponta para a aula 8

#### Scenario: Marcar à mão
- **WHEN** o usuário marca a aula 9 como concluída sem tê-la assistido na plataforma
- **THEN** ela aparece como concluída e conta no progresso da playlist

#### Scenario: Desmarcar
- **WHEN** o usuário desmarca uma aula concluída
- **THEN** ela volta a não concluída, mantendo o último ponto salvo

#### Scenario: Reassistir uma aula concluída
- **WHEN** o usuário reabre uma aula concluída e assiste um trecho
- **THEN** a aula continua concluída e "continuar" não volta para ela

### Requirement: Progresso da playlist
O sistema SHALL mostrar, para cada playlist, quantas aulas estão concluídas do total, o percentual e a próxima aula a assistir, e, para cada aula, se está não iniciada, em andamento (com o ponto salvo e o percentual) ou concluída.

#### Scenario: Lista de playlists
- **WHEN** o usuário abre a lista de playlists
- **THEN** vê para cada uma "12 de 40 aulas (30%)", a próxima aula e o botão de continuar

#### Scenario: Aulas da playlist
- **WHEN** o usuário abre uma playlist
- **THEN** cada aula mostra sua situação, e as em andamento mostram o ponto em que parou

### Requirement: Atalho para as questões da matéria
O sistema SHALL oferecer, na playlist e na aula, um atalho para resolver questões da matéria ligada à playlist, abrindo a resolução de questões com a matéria já selecionada. Se a playlist não tem matéria, o sistema MUST oferecer ligá-la a uma em vez do atalho.

#### Scenario: Resolver questões depois da aula
- **WHEN** o usuário termina uma aula de uma playlist ligada a "Língua Portuguesa" e aciona "Resolver questões"
- **THEN** a tela de resolução abre com a matéria "Língua Portuguesa" selecionada

#### Scenario: Playlist sem matéria
- **WHEN** a playlist não tem matéria ligada
- **THEN** o atalho de questões não aparece e o sistema oferece ligar a playlist a uma matéria

### Requirement: Isolamento por usuário
O progresso das aulas de um usuário MUST ser visível e alterável somente por ele.

#### Scenario: Outro usuário
- **WHEN** outro usuário autenticado consulta o progresso das aulas
- **THEN** não vê nem altera o do primeiro usuário
