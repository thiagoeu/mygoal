# Spec Delta

## Purpose

Deixa o usuário treinar com as questões do banco, corrigindo na hora com o gabarito oficial e registrando cada resposta para alimentar as estatísticas.

## ADDED Requirements

### Requirement: Montar lista de questões
O sistema SHALL montar uma lista a partir de filtros (banca, matéria, assunto e ano) e de uma quantidade de 1 a 100, sorteando questões com status "ok" e não anuladas. Se houver menos questões do que o pedido, MUST montar a lista com as disponíveis e avisar.

#### Scenario: Lista por filtros
- **WHEN** o usuário pede 20 questões de "Português" da banca "FGV"
- **THEN** o sistema monta uma lista com 20 questões sorteadas que atendem aos filtros

#### Scenario: Menos questões que o pedido
- **WHEN** o usuário pede 20 questões e só existem 12 que atendem aos filtros
- **THEN** o sistema monta a lista com 12 e avisa que só havia 12

#### Scenario: Nenhuma questão
- **WHEN** nenhuma questão atende aos filtros
- **THEN** o sistema não monta lista e mostra "nenhuma questão encontrada"

### Requirement: Filtros por histórico de respostas
O sistema SHALL oferecer as opções "só não resolvidas" e "só as que errei". A segunda considera a resposta mais recente de cada questão.

#### Scenario: Só não resolvidas
- **WHEN** o usuário ativa "só não resolvidas"
- **THEN** a lista não contém nenhuma questão que ele já tenha respondido

#### Scenario: Só as que errei
- **WHEN** o usuário ativa "só as que errei"
- **THEN** a lista contém só questões cuja resposta mais recente foi errada

### Requirement: Resposta com correção imediata
Ao confirmar uma resposta, o sistema SHALL mostrar na hora se está certa ou errada e qual é o gabarito oficial. A resposta MUST ser guardada com a data e a hora e MUST NOT ser alterada depois de confirmada.

#### Scenario: Resposta certa
- **WHEN** o usuário confirma a alternativa que coincide com o gabarito
- **THEN** o sistema mostra "certo" e guarda a resposta como certa

#### Scenario: Resposta errada
- **WHEN** o usuário confirma uma alternativa diferente do gabarito
- **THEN** o sistema mostra "errado" com o gabarito oficial e guarda a resposta como errada

#### Scenario: Resposta confirmada não muda
- **WHEN** o usuário tenta mudar a alternativa de uma questão já confirmada
- **THEN** o sistema não permite

### Requirement: Resumo da lista
Ao responder a última questão, o sistema SHALL mostrar o total de acertos, a taxa de acerto da lista e o resultado por matéria, e oferecer revisar as questões erradas.

#### Scenario: Fim da lista
- **WHEN** o usuário responde a última questão de uma lista de 20 e acertou 14
- **THEN** o sistema mostra "14 de 20 (70%)" e o resultado por matéria

### Requirement: Interromper a lista
O sistema MUST manter guardadas as respostas já confirmadas quando o usuário sair de uma lista antes do fim. A lista interrompida não precisa ser retomada.

#### Scenario: Sair no meio
- **WHEN** o usuário confirma 8 respostas de uma lista de 20 e sai
- **THEN** as 8 respostas continuam guardadas e contam nas estatísticas

### Requirement: Sinalizar questão com problema
O sistema SHALL permitir sinalizar uma questão com problema durante a resolução, e a questão MUST voltar ao status "revisar" com o motivo "sinalizada pelo usuário".

#### Scenario: Sinalizar
- **WHEN** o usuário sinaliza uma questão com enunciado cortado
- **THEN** a questão vai para a fila de revisão e deixa de entrar em novas listas
