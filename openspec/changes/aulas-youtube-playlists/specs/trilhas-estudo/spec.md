# Spec Delta

## Purpose

Oferece trilhas de estudo prontas, montadas por pesquisa, com as playlists de YouTube mais recomendadas para o conteúdo que cai em quase todo concurso. O usuário adiciona uma trilha com um clique e acompanha nela a aula e o ponto em que parou.

## ADDED Requirements

### Requirement: Catálogo de trilhas curadas
O sistema SHALL oferecer um catálogo de trilhas, cada uma com nome, matéria e uma ou mais playlists em ordem de estudo. Cada playlist do catálogo MUST mostrar o professor ou canal, a quantidade de aulas, o motivo da recomendação e as fontes em que foi recomendada. O sistema MUST NOT incluir no catálogo uma playlist cujo link não tenha sido conferido como existente.

#### Scenario: Ver o catálogo
- **WHEN** o usuário abre o catálogo de trilhas
- **THEN** vê as trilhas por matéria, cada playlist com professor, número de aulas, motivo da escolha e links das fontes

#### Scenario: Trilha já adicionada
- **WHEN** o usuário já adicionou uma trilha
- **THEN** o catálogo mostra que ela já está na conta dele e leva ao progresso, em vez de oferecer adicionar de novo

### Requirement: Adicionar uma trilha à conta
O sistema SHALL permitir adicionar uma trilha à conta do usuário com um clique. Adicionar MUST cadastrar as playlists da trilha como playlists do usuário, na ordem da trilha, ligar cada uma à matéria correspondente (criando a matéria se o usuário ainda não tiver) e MUST NOT duplicar playlists que o usuário já tem. Se uma playlist da trilha não puder ser lida, o sistema MUST informar qual e MUST manter as demais.

#### Scenario: Adicionar trilha de Português
- **WHEN** o usuário adiciona a trilha de Língua Portuguesa e não tem essa matéria
- **THEN** a matéria "Língua Portuguesa" é criada, as playlists da trilha entram na ordem, ligadas a ela, e as aulas ficam prontas para assistir

#### Scenario: Playlist que o usuário já tinha
- **WHEN** a trilha contém uma playlist que o usuário já cadastrou por link
- **THEN** o sistema reaproveita a existente, com o progresso dela, e não cria outra

#### Scenario: Playlist ilegível
- **WHEN** uma das playlists da trilha não pode ser lida no momento
- **THEN** o sistema avisa qual falhou, adiciona as outras e permite tentar de novo a que falhou

### Requirement: Progresso da trilha
O sistema SHALL mostrar o progresso de cada trilha adicionada (aulas concluídas do total, somando as playlists dela) e a próxima aula a assistir dentro da trilha, na ordem da trilha.

#### Scenario: Trilha em andamento
- **WHEN** o usuário concluiu 30 das 120 aulas de uma trilha com duas playlists
- **THEN** a trilha mostra "30 de 120 aulas (25%)" e a próxima aula, que é a seguinte da primeira playlist ainda incompleta

#### Scenario: Primeira playlist concluída
- **WHEN** o usuário conclui todas as aulas da primeira playlist da trilha
- **THEN** a próxima aula passa a ser a primeira da segunda playlist
