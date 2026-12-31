# Spec Delta

## Purpose

Organiza o conteúdo que o usuário precisa estudar: as matérias do concurso e os tópicos do edital de cada uma. A lista de tópicos funciona como guia do que já foi visto e do que ainda falta, e também como a lista de assuntos usada para classificar as questões do banco.

## ADDED Requirements

### Requirement: Cadastro de matérias
O sistema SHALL permitir criar, renomear e excluir matérias. O nome MUST ser obrigatório e único para o mesmo usuário, sem diferenciar maiúsculas de minúsculas.

#### Scenario: Criar matéria
- **WHEN** o usuário cria a matéria "Direito Constitucional"
- **THEN** ela aparece na lista de matérias dele

#### Scenario: Nome repetido
- **WHEN** o usuário tenta criar "direito constitucional" e já existe "Direito Constitucional"
- **THEN** o sistema recusa e informa que a matéria já existe

#### Scenario: Nome vazio
- **WHEN** o usuário tenta salvar uma matéria sem nome
- **THEN** o sistema recusa e pede o nome

### Requirement: Exclusão de matéria com histórico
O sistema MUST pedir confirmação antes de excluir uma matéria. A confirmação MUST informar quantas sessões, tópicos, questões e respostas serão excluídos junto com ela.

#### Scenario: Excluir matéria com histórico
- **WHEN** o usuário exclui uma matéria que tem 12 sessões, 5 tópicos, 40 questões e 120 respostas
- **THEN** o sistema avisa que 12 sessões, 5 tópicos, 40 questões e 120 respostas serão apagados e só exclui depois da confirmação

#### Scenario: Cancelar exclusão
- **WHEN** o usuário cancela a confirmação
- **THEN** a matéria, as sessões, os tópicos, as questões e as respostas continuam como estavam

### Requirement: Tópicos do edital
O sistema SHALL permitir criar, renomear, excluir e marcar como concluído ou não concluído os tópicos de uma matéria.

#### Scenario: Adicionar tópico
- **WHEN** o usuário adiciona o tópico "Direitos fundamentais" em "Direito Constitucional"
- **THEN** o tópico aparece nessa matéria como não concluído

#### Scenario: Marcar tópico concluído
- **WHEN** o usuário marca um tópico como concluído
- **THEN** o tópico aparece como concluído, e a marcação continua após recarregar a página

#### Scenario: Desmarcar tópico
- **WHEN** o usuário desmarca um tópico concluído
- **THEN** o tópico volta a ser não concluído

### Requirement: Exclusão de tópico
Ao excluir um tópico, o sistema MUST manter as questões ligadas a ele, que passam a ficar "sem assunto".

#### Scenario: Excluir tópico com questões
- **WHEN** o usuário exclui um tópico que é o assunto de 8 questões
- **THEN** o tópico é excluído e as 8 questões continuam no banco, agora "sem assunto"

### Requirement: Progresso do edital por matéria
O sistema SHALL mostrar, em cada matéria, quantos tópicos foram concluídos e o percentual sobre o total.

#### Scenario: Matéria com tópicos
- **WHEN** a matéria tem 10 tópicos e 4 estão concluídos
- **THEN** o sistema mostra "4 de 10 (40%)"

#### Scenario: Matéria sem tópicos
- **WHEN** a matéria não tem tópicos
- **THEN** o sistema mostra "sem tópicos" em vez de um percentual
