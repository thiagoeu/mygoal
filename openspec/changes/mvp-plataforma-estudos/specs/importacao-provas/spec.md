# Spec Delta

## Purpose

Transforma os PDFs de uma prova e do seu gabarito oficial em questões estruturadas na conta do usuário, sem IA e sem serviço pago, e separa para revisão tudo o que não puder ser extraído com segurança.

## ADDED Requirements

### Requirement: Entrada da importação
O importador SHALL receber o PDF da prova, o gabarito definitivo e a identificação da prova: banca, órgão, cargo, ano e tipo ou cor da prova. Para uma banca sem suporte, MUST encerrar com um erro que lista as bancas suportadas, sem gravar nada.

#### Scenario: Importação completa
- **WHEN** o usuário informa a prova, o gabarito e a identificação de uma banca suportada
- **THEN** o importador extrai as questões e mostra o relatório da importação

#### Scenario: Banca sem suporte
- **WHEN** o usuário informa uma banca que o importador não conhece
- **THEN** o importador encerra com erro, lista as bancas suportadas e não grava nada

#### Scenario: Identificação incompleta
- **WHEN** o usuário não informa o ano da prova
- **THEN** o importador encerra pedindo o campo que falta e não grava nada

### Requirement: Extração separada do envio e sem IA
A extração SHALL gerar um arquivo local com as questões, que o usuário pode abrir e conferir antes de enviar. A extração e o casamento com o gabarito MUST funcionar sem internet, sem modelo de IA e sem serviço pago.

#### Scenario: Extração sem rede
- **WHEN** o usuário roda a extração sem internet e sem nenhum modelo configurado
- **THEN** o arquivo local com as questões é gerado normalmente

#### Scenario: Conferir antes de enviar
- **WHEN** a extração termina
- **THEN** nada foi gravado na conta do usuário até que ele peça o envio

### Requirement: Tipos de questão
O importador SHALL extrair número, enunciado e alternativas de questões de múltipla escolha (alternativas de A até E) e de questões de certo ou errado.

#### Scenario: Múltipla escolha
- **WHEN** a prova tem uma questão com enunciado e alternativas de A a E
- **THEN** a questão é extraída com o número, o enunciado e as cinco alternativas

#### Scenario: Certo ou errado
- **WHEN** a prova tem um item para julgar como certo ou errado
- **THEN** a questão é extraída como do tipo certo ou errado, sem alternativas

#### Scenario: Prova em duas colunas
- **WHEN** a prova está diagramada em duas colunas por página
- **THEN** as questões são extraídas na ordem correta, sem misturar texto das duas colunas

### Requirement: Texto associado e figuras
Um texto compartilhado por várias questões SHALL ser guardado uma única vez e ligado a todas elas. Uma figura, gráfico ou tabela da questão MUST ser guardada como imagem e exibida junto com a questão.

#### Scenario: Texto compartilhado
- **WHEN** um texto serve de base para as questões 1 a 5
- **THEN** o texto é guardado uma vez e as cinco questões ficam ligadas a ele

#### Scenario: Questão com figura
- **WHEN** uma questão contém uma figura ou tabela
- **THEN** a imagem é guardada e aparece junto com a questão

### Requirement: Casamento com o gabarito
O importador SHALL casar cada questão com a resposta do gabarito pelo número da questão e MUST marcar como anulada a questão que o gabarito indicar como anulada.

#### Scenario: Gabarito casado
- **WHEN** o gabarito indica a alternativa C para a questão 7
- **THEN** a questão 7 fica com o gabarito C

#### Scenario: Questão anulada
- **WHEN** o gabarito indica que a questão 12 foi anulada
- **THEN** a questão 12 fica marcada como anulada

### Requirement: Validação automática
Depois da extração, o importador MUST conferir se há lacunas na numeração, se a quantidade de alternativas é a esperada, se o enunciado não está vazio e se toda questão não anulada tem gabarito. A questão que falhar MUST receber o status "revisar" com o motivo, e nunca "ok".

#### Scenario: Questão válida
- **WHEN** uma questão passa em todas as conferências
- **THEN** ela recebe o status "ok"

#### Scenario: Alternativa faltando
- **WHEN** uma questão de múltipla escolha foi extraída com 4 alternativas em vez de 5
- **THEN** ela recebe o status "revisar" com o motivo "alternativas incompletas"

#### Scenario: Questão sem resposta no gabarito
- **WHEN** a questão 30 não tem resposta no gabarito e não está anulada
- **THEN** ela recebe o status "revisar" com o motivo "sem gabarito"

#### Scenario: Questão não encontrada
- **WHEN** o gabarito tem 80 questões e a extração encontrou só 78
- **THEN** o relatório lista os números das 2 questões que não foram encontradas

### Requirement: Matéria pelo cabeçalho
O importador SHALL atribuir a cada questão a matéria do cabeçalho de seção da prova em que ela aparece, aceitando apelidos configurados, como "Língua Portuguesa" para "Português", e uma faixa de questões informada pelo usuário. Se a matéria ainda não existir para o usuário, MUST ser criada.

#### Scenario: Cabeçalho reconhecido
- **WHEN** as questões 1 a 10 vêm abaixo do cabeçalho "LÍNGUA PORTUGUESA"
- **THEN** elas recebem a matéria correspondente a esse cabeçalho

#### Scenario: Faixa informada pelo usuário
- **WHEN** a prova não tem cabeçalhos e o usuário informa que as questões 1 a 10 são de "Português"
- **THEN** essas questões recebem a matéria "Português"

#### Scenario: Matéria já existente
- **WHEN** o usuário já tem a matéria "Português" e a importação traz "português"
- **THEN** a matéria existente é reaproveitada e nenhuma matéria duplicada é criada

#### Scenario: Matéria não identificada
- **WHEN** uma questão não tem cabeçalho nem faixa informada
- **THEN** ela recebe o status "revisar" com o motivo "matéria não identificada"

### Requirement: Sem duplicatas
Importar de novo o mesmo PDF de prova MUST NOT criar questões repetidas. Uma questão com o mesmo enunciado e as mesmas alternativas de uma já guardada MUST ser ignorada e contada como duplicada.

#### Scenario: Reimportar a mesma prova
- **WHEN** o usuário importa duas vezes o mesmo PDF de prova
- **THEN** a segunda importação não cria nenhuma questão e o relatório informa que a prova já foi importada

#### Scenario: Mesma questão em outra prova
- **WHEN** uma prova de outro cargo repete uma questão já guardada, com o mesmo enunciado e as mesmas alternativas
- **THEN** a questão repetida é ignorada e contada como duplicada no relatório

### Requirement: PDF escaneado
Quando o PDF não tiver camada de texto, o importador SHALL aplicar OCR, se estiver instalado, e marcar as questões resultantes como "revisar". Sem OCR instalado, MUST encerrar com um erro que explica como instalá-lo.

#### Scenario: Escaneado com OCR instalado
- **WHEN** o PDF é uma imagem escaneada e o OCR está instalado
- **THEN** as questões são extraídas e todas ficam com o status "revisar"

#### Scenario: Escaneado sem OCR
- **WHEN** o PDF é uma imagem escaneada e o OCR não está instalado
- **THEN** o importador encerra com erro explicando como instalar o OCR, sem gravar nada

### Requirement: Relatório da importação
Ao final, o importador SHALL mostrar o total de questões encontradas, quantas ficaram "ok", quantas ficaram em "revisar", quantas são anuladas, quantas duplicadas foram ignoradas e os números das questões esperadas que não foram encontradas.

#### Scenario: Relatório com falhas
- **WHEN** a importação encontra 78 questões, sendo 70 ok, 6 em revisão e 2 anuladas, e o gabarito tem 80
- **THEN** o relatório mostra esses totais e os números das 2 questões que faltam

### Requirement: Gravação na conta do usuário
O envio SHALL gravar questões, textos e imagens na conta do usuário que se autenticou com o próprio login, e MUST NOT usar credenciais de administrador do banco.

#### Scenario: Envio autenticado
- **WHEN** o usuário envia a prova depois de entrar com o próprio login
- **THEN** as questões ficam visíveis só para ele

#### Scenario: Login inválido
- **WHEN** o usuário tenta enviar com credenciais inválidas
- **THEN** o envio falha com uma mensagem clara e nada é gravado
