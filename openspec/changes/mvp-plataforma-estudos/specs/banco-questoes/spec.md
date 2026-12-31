# Spec Delta

## Purpose

Guarda as questões importadas do usuário e permite consultá-las, revisá-las e corrigi-las, para que só questões confiáveis cheguem às listas de estudo.

## ADDED Requirements

### Requirement: Dados da questão
Cada questão SHALL guardar banca, órgão, cargo, ano, tipo da prova, número, tipo da questão, matéria, assunto opcional, enunciado, alternativas, gabarito, indicação de anulada e status ("ok" ou "revisar"). O texto associado e as imagens MUST ser exibidos junto com a questão.

#### Scenario: Ver uma questão
- **WHEN** o usuário abre uma questão que tem texto associado e uma figura
- **THEN** ele vê o texto, a figura, o enunciado e as alternativas, além da banca, do órgão e do ano

### Requirement: Listagem e filtros
O sistema SHALL listar as questões do usuário em páginas e permitir filtrar por banca, órgão, ano, matéria, assunto e status, mostrando o total de questões do filtro.

#### Scenario: Filtrar por banca e matéria
- **WHEN** o usuário filtra pela banca "FGV" e pela matéria "Português"
- **THEN** a lista mostra só as questões que atendem aos dois filtros e o total delas

#### Scenario: Filtro sem resultado
- **WHEN** nenhuma questão atende aos filtros
- **THEN** o sistema mostra "nenhuma questão encontrada" e oferece limpar os filtros

### Requirement: Fila de revisão
O sistema SHALL listar as questões com status "revisar" junto com o motivo da falha. O usuário SHALL poder corrigi-las e marcá-las como "ok", e o sistema MUST recusar marcar como "ok" uma questão sem matéria ou sem gabarito, a menos que esteja anulada.

#### Scenario: Ver o motivo
- **WHEN** o usuário abre a fila de revisão
- **THEN** cada questão mostra o motivo, como "alternativas incompletas" ou "sem gabarito"

#### Scenario: Corrigir e aprovar
- **WHEN** o usuário completa a alternativa que faltava e marca a questão como "ok"
- **THEN** ela sai da fila e passa a poder entrar nas listas de estudo

#### Scenario: Aprovar sem gabarito
- **WHEN** o usuário tenta marcar como "ok" uma questão sem gabarito e que não está anulada
- **THEN** o sistema recusa e pede o gabarito

### Requirement: Edição da questão
O sistema SHALL permitir editar enunciado, alternativas, gabarito, matéria e assunto de uma questão. O gabarito MUST ser uma das alternativas da questão, ou "certo" ou "errado" nas questões de certo ou errado.

#### Scenario: Gabarito inválido
- **WHEN** o usuário informa o gabarito "E" numa questão que só tem as alternativas A a D
- **THEN** o sistema recusa e informa as alternativas válidas

#### Scenario: Corrigir o gabarito com respostas já dadas
- **WHEN** o usuário corrige o gabarito de uma questão que já tem respostas
- **THEN** a correção dessas respostas é recalculada e as estatísticas passam a usar o resultado novo

### Requirement: Questão anulada
Uma questão anulada SHALL aparecer no banco com a indicação "anulada" e MUST NOT entrar nas listas de estudo.

#### Scenario: Anulada fora das listas
- **WHEN** o usuário monta uma lista de uma matéria que tem uma questão anulada
- **THEN** a questão anulada não aparece na lista

### Requirement: Exclusão de questão
O sistema MUST pedir confirmação antes de excluir uma questão, informando quantas respostas serão excluídas junto com ela.

#### Scenario: Excluir questão com respostas
- **WHEN** o usuário exclui uma questão que tem 3 respostas
- **THEN** o sistema avisa que 3 respostas serão apagadas e só exclui depois da confirmação

### Requirement: Banco vazio
O sistema MUST mostrar uma orientação de como importar uma prova quando o usuário ainda não tiver questões.

#### Scenario: Usuário sem questões
- **WHEN** o usuário abre o banco sem nenhuma questão
- **THEN** ele vê os passos para importar uma prova, em vez de uma lista vazia
