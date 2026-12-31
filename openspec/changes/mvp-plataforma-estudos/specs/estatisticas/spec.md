# Spec Delta

## Purpose

Transforma as sessões de estudo e as respostas dadas na plataforma em indicadores de desempenho e de evolução, para que o usuário veja como está progredindo e qual matéria, assunto ou banca precisa de mais atenção.

## ADDED Requirements

### Requirement: Regras de cálculo
A taxa de acerto SHALL ser a soma das questões certas dividida pela soma das questões feitas, mostrada como percentual inteiro. Sem questões feitas, o sistema MUST mostrar "—" em vez de 0%. A semana MUST ir de segunda a domingo no fuso horário do usuário.

#### Scenario: Taxa ponderada pelas questões
- **WHEN** há uma sessão com 10 questões e 10 certas e outra com 90 questões e 45 certas
- **THEN** a taxa de acerto é 55% (55 de 100), e não 75% (média das taxas)

#### Scenario: Sem questões
- **WHEN** o período só tem sessões com 0 questões e nenhuma resposta
- **THEN** a taxa de acerto aparece como "—"

#### Scenario: Domingo e segunda
- **WHEN** há uma sessão no domingo e outra na segunda seguinte
- **THEN** elas contam em semanas diferentes

### Requirement: Origem das questões contadas
As questões feitas e certas SHALL somar as das sessões de estudo e as respostas dadas na plataforma, e cada resposta conta como 1 questão. Uma resposta MUST contar no dia local em que foi dada. Respostas a questões anuladas MUST NOT contar. O tempo estudado MUST vir só das sessões.

#### Scenario: Sessões e respostas somam
- **WHEN** o usuário tem uma sessão com 10 questões e 8 certas e, no mesmo período, respondeu 10 questões na plataforma e acertou 4
- **THEN** o período mostra 20 questões e taxa de acerto de 60%

#### Scenario: Resposta perto da meia-noite
- **WHEN** o usuário responde uma questão às 23h30 de domingo, no horário local, quando já é segunda em UTC
- **THEN** a resposta conta na semana que termina nesse domingo

#### Scenario: Questão anulada depois
- **WHEN** o usuário respondeu uma questão que depois foi marcada como anulada
- **THEN** a resposta deixa de contar nas estatísticas

#### Scenario: Responder não soma tempo
- **WHEN** o usuário responde 20 questões na plataforma e não registra nenhuma sessão
- **THEN** o tempo estudado não aumenta

### Requirement: Resumo geral
O painel SHALL mostrar, considerando todas as sessões e respostas, o tempo total estudado em horas e minutos, o total de questões feitas e a taxa de acerto geral.

#### Scenario: Resumo com sessões e respostas
- **WHEN** as sessões somam 754 minutos, 250 questões e 175 certas, e o usuário respondeu 50 questões na plataforma e acertou 35
- **THEN** o painel mostra "12h 34min", "300 questões" e "70%"

### Requirement: Semana atual comparada com a anterior
O painel SHALL mostrar o tempo estudado e a taxa de acerto da semana atual ao lado dos valores da semana anterior.

#### Scenario: Comparação
- **WHEN** o usuário estudou 5h na semana passada e 7h nesta semana
- **THEN** o painel mostra 7h nesta semana e 5h na semana anterior

### Requirement: Desempenho por matéria
O painel SHALL mostrar, para cada matéria, o tempo total, as questões feitas, a taxa de acerto e a data do último estudo, que é a da sessão ou resposta mais recente. Uma matéria sem sessões nem respostas MUST aparecer com "nunca estudada".

#### Scenario: Matéria estudada
- **WHEN** "Português" tem 3 sessões e a última atividade, uma sessão ou resposta, foi em 10/03
- **THEN** a linha de "Português" mostra os totais e "último estudo: 10/03"

#### Scenario: Matéria sem atividade
- **WHEN** "Raciocínio Lógico" não tem sessões nem respostas
- **THEN** a linha mostra "nunca estudada"

### Requirement: Desempenho por assunto e por banca
O painel SHALL mostrar o número de questões respondidas e a taxa de acerto por assunto e por banca, considerando só as respostas dadas na plataforma, porque as sessões não têm assunto nem banca. Questões sem assunto MUST aparecer agrupadas como "sem assunto".

#### Scenario: Por assunto
- **WHEN** o usuário respondeu 20 questões do assunto "Concordância verbal" e acertou 12
- **THEN** o painel mostra "Concordância verbal: 20 questões, 60%"

#### Scenario: Por banca
- **WHEN** o usuário respondeu 30 questões da banca "FGV" e acertou 21
- **THEN** o painel mostra "FGV: 30 questões, 70%"

#### Scenario: Sessões ficam de fora
- **WHEN** o usuário tem uma sessão com 30 questões de "Português" e nenhuma resposta na plataforma
- **THEN** essa sessão não aparece em nenhum assunto nem em nenhuma banca

#### Scenario: Questão sem assunto
- **WHEN** o usuário respondeu questões que ainda estão "sem assunto"
- **THEN** elas aparecem agrupadas em "sem assunto"

### Requirement: Evolução semanal
O painel SHALL mostrar dois gráficos das últimas 12 semanas, incluindo a atual: tempo estudado por semana e taxa de acerto por semana. Semanas sem estudo MUST aparecer com tempo zero e sem ponto de acerto.

#### Scenario: Semana sem estudo
- **WHEN** o usuário não estudou numa das últimas 12 semanas
- **THEN** o gráfico de tempo mostra 0 nessa semana e o gráfico de acerto deixa a semana sem ponto

#### Scenario: Histórico curto
- **WHEN** o usuário começou a estudar há 2 semanas
- **THEN** os gráficos mostram as 12 semanas, com zero nas 10 semanas anteriores ao início

### Requirement: Sugestão de foco
O painel SHALL sugerir uma matéria para estudar e dizer o motivo, nesta ordem: uma matéria nunca estudada; senão, a de menor taxa de acerto entre as com pelo menos 10 questões; senão, a que está há mais dias sem estudo, contados desde a sessão ou resposta mais recente. Empates MUST seguir a ordem alfabética.

#### Scenario: Matéria nunca estudada
- **WHEN** "Raciocínio Lógico" não tem sessões nem respostas
- **THEN** o painel sugere "Raciocínio Lógico" com o motivo "ainda não estudada"

#### Scenario: Menor taxa de acerto
- **WHEN** todas as matérias foram estudadas e "Informática" tem 55% em 40 questões, a menor taxa
- **THEN** o painel sugere "Informática" com o motivo "menor taxa de acerto (55%)"

#### Scenario: Poucas questões
- **WHEN** todas as matérias foram estudadas e nenhuma tem 10 ou mais questões
- **THEN** o painel sugere a matéria há mais dias sem estudo, com o motivo "há N dias sem estudo"

#### Scenario: Sem matérias
- **WHEN** o usuário não tem matérias
- **THEN** o painel não mostra sugestão e oferece cadastrar a primeira matéria

### Requirement: Painel vazio
O sistema MUST mostrar uma orientação de primeiros passos quando o usuário ainda não tiver sessões nem respostas.

#### Scenario: Usuário novo
- **WHEN** um usuário recém-cadastrado abre o painel
- **THEN** ele vê os passos "cadastre uma matéria" e "registre uma sessão ou resolva questões do banco", com links, em vez de gráficos vazios
