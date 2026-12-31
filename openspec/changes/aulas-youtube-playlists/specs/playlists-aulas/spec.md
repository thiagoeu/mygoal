# Spec Delta

## Purpose

Reúne as playlists de videoaulas do YouTube que o usuário usa para estudar e as aulas de cada uma, guardadas na conta dele, na ordem da playlist, e ligadas a uma matéria. É o catálogo de conteúdo; o acompanhamento de onde ele parou fica em `progresso-aulas`.

## ADDED Requirements

### Requirement: Cadastro de playlist por link
O sistema SHALL permitir cadastrar uma playlist do YouTube informando o link (ou só o identificador da playlist). O sistema MUST recusar um link que não seja de uma playlist e MUST recusar uma playlist que o usuário já cadastrou.

#### Scenario: Cadastrar uma playlist
- **WHEN** o usuário informa o link de uma playlist pública do YouTube
- **THEN** a playlist aparece na lista dele com o título e a quantidade de aulas

#### Scenario: Link que não é de playlist
- **WHEN** o usuário informa um texto ou um link que não identifica uma playlist
- **THEN** o sistema recusa e explica que precisa do link de uma playlist

#### Scenario: Playlist repetida
- **WHEN** o usuário cadastra uma playlist que já está na lista dele
- **THEN** o sistema recusa e informa que ela já foi cadastrada

### Requirement: Leitura das aulas da playlist
Ao cadastrar uma playlist, o sistema SHALL ler a lista de vídeos dela e guardar cada um como uma aula, com identificador do vídeo, título e posição, na ordem da playlist. Se a playlist não puder ser lida (privada, inexistente ou vazia), o sistema MUST avisar o motivo provável e MUST NOT guardar uma playlist sem aulas.

#### Scenario: Playlist com vários vídeos
- **WHEN** o usuário cadastra uma playlist com 40 vídeos
- **THEN** o sistema guarda 40 aulas, numeradas na ordem da playlist

#### Scenario: Playlist privada
- **WHEN** o usuário cadastra uma playlist privada ou inexistente
- **THEN** o sistema avisa que não conseguiu ler a playlist e sugere conferir se ela é pública ou não listada, e nada é guardado

### Requirement: Atualização das aulas
O sistema SHALL permitir ao usuário atualizar uma playlist para trazer vídeos que o autor acrescentou depois. A atualização MUST manter o progresso das aulas que já existiam e MUST NOT apagar aulas, mesmo que o vídeo tenha saído da playlist.

#### Scenario: Vídeos novos na playlist
- **WHEN** a playlist tinha 40 aulas, o autor acrescentou 5 vídeos e o usuário atualiza
- **THEN** a playlist passa a ter 45 aulas e as 40 anteriores mantêm o ponto e a situação de concluída

### Requirement: Ligação com a matéria
O sistema SHALL permitir ligar cada playlist a uma matéria do usuário, trocar a ligação ou deixá-la sem matéria. Excluir a matéria MUST NOT excluir a playlist, que apenas fica sem matéria.

#### Scenario: Ligar a uma matéria
- **WHEN** o usuário liga a playlist "Português - Aulão" à matéria "Língua Portuguesa"
- **THEN** a playlist aparece associada a essa matéria

#### Scenario: Matéria excluída
- **WHEN** o usuário exclui uma matéria que tem uma playlist ligada
- **THEN** a playlist e o progresso das aulas continuam, e ela passa a aparecer sem matéria

### Requirement: Título e ordem
O sistema SHALL permitir renomear a playlist e reordenar a lista de playlists. Os títulos das aulas MUST ser os do YouTube; se o título de uma aula não puder ser obtido, o sistema MUST mostrar "Aula N" e completar o título assim que o vídeo for aberto.

#### Scenario: Renomear
- **WHEN** o usuário troca o título da playlist para "Constitucional - Prof. X"
- **THEN** a lista e a página da playlist passam a mostrar o novo título

#### Scenario: Título indisponível
- **WHEN** o título de uma aula não pôde ser obtido no cadastro
- **THEN** a aula aparece como "Aula 7" e passa a mostrar o título real depois de aberta no player

### Requirement: Exclusão de playlist
O sistema MUST pedir confirmação antes de excluir uma playlist e MUST informar quantas aulas e quantas aulas concluídas serão apagadas junto com ela.

#### Scenario: Excluir com progresso
- **WHEN** o usuário exclui uma playlist com 40 aulas, das quais 12 concluídas
- **THEN** o sistema avisa que 40 aulas (12 concluídas) serão apagadas e só exclui depois da confirmação

### Requirement: Isolamento por usuário
As playlists e as aulas de um usuário MUST ser visíveis e alteráveis somente por ele.

#### Scenario: Outro usuário
- **WHEN** outro usuário autenticado consulta as playlists e as aulas
- **THEN** não vê nada do primeiro usuário e não consegue alterar nada
