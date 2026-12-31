# Spec Delta

## Purpose

Guarda cada sessão de estudo do usuário: o tempo estudado e as questões feitas fora da plataforma, como em livros e outros sites. As questões resolvidas dentro da plataforma são registradas sozinhas como respostas. Sessões e respostas são a base das estatísticas e metas.

## ADDED Requirements

### Requirement: Registrar sessão de estudo
O sistema SHALL permitir registrar uma sessão com data, matéria, minutos estudados, questões feitas, questões certas e uma observação opcional. A data MUST vir preenchida com o dia de hoje.

#### Scenario: Sessão completa
- **WHEN** o usuário registra 90 minutos de "Português" hoje, com 30 questões e 24 certas
- **THEN** a sessão é salva e aparece no histórico e no painel

#### Scenario: Sessão só de leitura
- **WHEN** o usuário registra 60 minutos com 0 questões
- **THEN** a sessão é salva e conta só para as horas, não para a taxa de acerto

#### Scenario: Sessão só de questões
- **WHEN** o usuário registra 0 minutos com 20 questões e 15 certas
- **THEN** a sessão é salva e conta só para as questões e a taxa de acerto

### Requirement: Validação da sessão
O sistema MUST recusar uma sessão sem matéria, com data futura, com valores negativos, com mais certas do que feitas, com mais de 1440 minutos ou com minutos e questões ambos iguais a zero.

#### Scenario: Mais certas do que feitas
- **WHEN** o usuário informa 10 questões feitas e 12 certas
- **THEN** o sistema não salva e explica que as certas não podem passar das feitas

#### Scenario: Data futura
- **WHEN** o usuário escolhe uma data depois de hoje
- **THEN** o sistema não salva e explica que a data não pode ser futura

#### Scenario: Sessão vazia
- **WHEN** o usuário informa 0 minutos e 0 questões
- **THEN** o sistema não salva e pede tempo ou questões

### Requirement: Registro sem matérias cadastradas
O sistema MUST levar o usuário a cadastrar uma matéria quando ele tentar registrar uma sessão sem ter nenhuma.

#### Scenario: Primeira sessão sem matéria
- **WHEN** o usuário sem matérias abre o registro de sessão
- **THEN** o sistema avisa que é preciso criar uma matéria e oferece um link para isso

### Requirement: Histórico de sessões
O sistema SHALL listar as sessões da mais recente para a mais antiga, permitir filtrar por matéria e permitir editar ou excluir qualquer sessão. A exclusão MUST pedir confirmação.

#### Scenario: Ver histórico
- **WHEN** o usuário abre o histórico
- **THEN** ele vê as sessões da mais recente para a mais antiga, com data, matéria, minutos, questões e certas

#### Scenario: Filtrar por matéria
- **WHEN** o usuário filtra por "Português"
- **THEN** a lista mostra só as sessões de "Português"

#### Scenario: Editar sessão
- **WHEN** o usuário corrige as questões certas de uma sessão de 24 para 25
- **THEN** a sessão passa a mostrar 25 e as estatísticas usam o novo valor

#### Scenario: Excluir sessão
- **WHEN** o usuário confirma a exclusão de uma sessão
- **THEN** ela some do histórico e deixa de contar nas estatísticas

### Requirement: Questões resolvidas na plataforma
O formulário de registro MUST avisar que as questões resolvidas na plataforma já são contadas sozinhas e que a sessão serve para o tempo de estudo e para questões feitas fora dela.

#### Scenario: Aviso no formulário
- **WHEN** o usuário abre o formulário de registro de sessão
- **THEN** ele vê o aviso de que as questões resolvidas na plataforma não devem ser lançadas de novo
