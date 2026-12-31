# Spec Delta

## Purpose

Permite que o usuário defina, se quiser, metas semanais de tempo, de questões e de taxa de acerto, e acompanhe no painel quanto já cumpriu na semana atual.

## ADDED Requirements

### Requirement: Definir metas semanais
O sistema SHALL permitir definir, alterar ou remover, cada uma de forma independente, três metas semanais: horas de estudo (de 0,5 a 168, em passos de 0,5), questões feitas (inteiro de 1 a 5000) e taxa de acerto (inteiro de 1 a 100%). Todas MUST ser opcionais.

#### Scenario: Definir só a meta de horas
- **WHEN** o usuário define 20 horas por semana e deixa as outras em branco
- **THEN** o sistema salva a meta de horas e não mostra progresso de questões nem de acerto

#### Scenario: Valor fora do limite
- **WHEN** o usuário informa uma meta de acerto de 120%
- **THEN** o sistema não salva e mostra o limite permitido

#### Scenario: Remover meta
- **WHEN** o usuário apaga o valor da meta de questões e salva
- **THEN** a meta de questões deixa de existir e some do painel

### Requirement: Progresso da semana atual
O painel SHALL mostrar, para cada meta definida, o valor feito na semana atual, o valor da meta e o percentual cumprido. Ao chegar a 100% ou mais, o sistema MUST indicar "meta batida". O feito de questões e de acerto MUST seguir as regras de `estatisticas`, somando sessões e respostas.

#### Scenario: Meta de horas em andamento
- **WHEN** a meta é 20h e o usuário estudou 8h nesta semana
- **THEN** o painel mostra "8h de 20h (40%)"

#### Scenario: Meta de questões batida
- **WHEN** a meta é 200 questões e o usuário fez 230 nesta semana
- **THEN** o painel mostra "230 de 200" com a indicação "meta batida"

#### Scenario: Respostas contam para a meta de questões
- **WHEN** a meta é 200 questões e o usuário tem 120 questões em sessões e 30 respostas na plataforma nesta semana
- **THEN** o painel mostra "150 de 200 (75%)"

### Requirement: Meta de taxa de acerto
A meta de acerto SHALL comparar a taxa de acerto da semana atual com o valor da meta. Sem questões na semana, o sistema MUST mostrar "sem questões nesta semana" em vez de um resultado.

#### Scenario: Acerto abaixo da meta
- **WHEN** a meta é 80% e a taxa da semana é 72%
- **THEN** o painel mostra "72% de 80%" sem a indicação "meta batida"

#### Scenario: Semana sem questões
- **WHEN** há meta de acerto e nenhuma questão nesta semana
- **THEN** o painel mostra "sem questões nesta semana"

### Requirement: Meta no gráfico semanal
Quando houver meta de horas, o gráfico de tempo por semana SHALL mostrar uma linha horizontal no valor da meta.

#### Scenario: Linha da meta
- **WHEN** a meta de horas é 20h
- **THEN** o gráfico de tempo semanal mostra uma linha em 20h, e dá para ver quais semanas ficaram acima ou abaixo

### Requirement: Painel sem metas
O sistema MUST mostrar um convite para definir metas quando nenhuma meta estiver definida, sem bloquear o uso do painel.

#### Scenario: Nenhuma meta
- **WHEN** o usuário não definiu metas
- **THEN** o painel mostra as estatísticas normalmente e um link "definir metas semanais"
