# Spec Delta

## Purpose

Associa cada questão a um tópico do edital já cadastrado, com custo mínimo e sem depender de um fornecedor de modelo específico, deixando a decisão final com o usuário.

## ADDED Requirements

### Requirement: Classificação opcional
A classificação por assunto SHALL ser opcional: importar, revisar e resolver questões MUST funcionar sem ela. Uma questão sem assunto fica no estado "sem assunto".

#### Scenario: Sem modelo configurado
- **WHEN** o usuário importa uma prova sem nenhum modelo configurado
- **THEN** as questões entram com o estado "sem assunto" e podem ser resolvidas normalmente

### Requirement: Assunto vem da lista de tópicos
O assunto de uma questão MUST ser um tópico já cadastrado na matéria dela. O sistema MUST NOT criar tópicos novos nem aceitar texto livre como assunto.

#### Scenario: Matéria sem tópicos
- **WHEN** a matéria da questão não tem tópicos cadastrados
- **THEN** a questão fica "sem assunto"

### Requirement: Sugestão por similaridade
Com um modelo de embeddings configurado, o sistema SHALL comparar o enunciado da questão com os tópicos da matéria e, se a similaridade passar do limiar de confiança, sugerir o tópico mais parecido com o estado "sugerido".

#### Scenario: Acima do limiar
- **WHEN** o enunciado é muito parecido com o tópico "Crase" da matéria "Português"
- **THEN** a questão recebe o tópico "Crase" com o estado "sugerido"

#### Scenario: Abaixo do limiar sem modelo de linguagem
- **WHEN** nenhum tópico passa do limiar e não há modelo de linguagem configurado
- **THEN** a questão continua "sem assunto"

### Requirement: Modelo de linguagem opcional e intercambiável
Se houver um modelo de linguagem configurado, o sistema SHALL consultá-lo só para as questões abaixo do limiar, por qualquer endpoint compatível com a API da OpenAI, definido apenas por endereço, nome do modelo e chave. A resposta MUST ser um dos tópicos da lista, e qualquer outra MUST ser descartada.

#### Scenario: Modelo escolhe um tópico da lista
- **WHEN** o modelo responde com um dos tópicos da matéria
- **THEN** a questão recebe esse tópico com o estado "sugerido"

#### Scenario: Resposta fora da lista
- **WHEN** o modelo responde com um texto que não é um dos tópicos
- **THEN** a resposta é descartada e a questão continua "sem assunto"

#### Scenario: Trocar de fornecedor
- **WHEN** o usuário troca o endereço e o nome do modelo na configuração
- **THEN** a classificação funciona com o novo fornecedor sem nenhuma outra alteração

### Requirement: Confirmação pelo usuário
O usuário SHALL poder confirmar ou trocar o assunto de qualquer questão. Um assunto confirmado MUST NOT ser alterado por classificação automática, e as confirmações SHALL servir de exemplo para as sugestões seguintes.

#### Scenario: Confirmar uma sugestão
- **WHEN** o usuário confirma o tópico sugerido de uma questão
- **THEN** o estado da questão passa a "confirmado"

#### Scenario: Reclassificação respeita o confirmado
- **WHEN** o sistema reclassifica as questões de uma matéria
- **THEN** as questões com assunto confirmado continuam como estavam

#### Scenario: Confirmação melhora as sugestões
- **WHEN** o usuário confirmou uma questão no tópico "Crase" e importa outra muito parecida com ela
- **THEN** a nova questão é sugerida para "Crase"

### Requirement: Reclassificação
O usuário SHALL poder reclassificar as questões "sem assunto" e "sugerido", por exemplo depois de cadastrar tópicos novos.

#### Scenario: Depois de cadastrar tópicos
- **WHEN** o usuário cadastra novos tópicos e pede a reclassificação
- **THEN** as questões "sem assunto" e "sugerido" da matéria são avaliadas de novo com a lista atualizada
