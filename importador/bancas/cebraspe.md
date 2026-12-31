# Cebraspe: notas de layout

Observações feitas nas provas reais de `importador/provas/` (ver `LEIA-ME.md` de lá). Servem de base para
o módulo `cebraspe.py`. O que ainda não foi confirmado em código está marcado com **(a confirmar)**.

## Estrutura geral das páginas

- Página A4 (595 × 842 pt). Exceção vista: a prova do DEPEN em A3 (842 × 1191).
- **Cabeçalho em toda página**: `CEBRASPE – <ÓRGÃO> – Aplicação|Edital: <ano>` (y ≈ 21–41), às vezes
  precedido de um código (`662001_01N27724`). Deve ser descartado, e é dele que vem o ano.
- **Rodapé**: blocos vazios ou só com espaço (y > 800). Descartar blocos sem texto.
- **Duas colunas**: esquerda em x ≈ 28–295 e direita em x ≈ 304–569. A ordem de blocos do PyMuPDF já vem
  coluna a coluna, mas deve ser ordenada explicitamente (coluna, depois y).
- **Seção**: título centralizado, como `-- CONHECIMENTOS ESPECÍFICOS --` (TCE-RJ). É o que dá a matéria ou
  o bloco da prova. **(a confirmar)** se todas as provas trazem o título por matéria.

## Questões de certo ou errado (PF, TCE-RJ, DEPEN)

- Um **comando** sem número abre cada grupo: "…, julgue os itens que se seguem." Ele vale para os itens
  seguintes até o próximo comando.
- O **item** começa pelo número seguido do texto, no mesmo bloco (`31 Armazenamento consiste…`). No DEPEN
  o número vem **sozinho numa linha**, antes do texto.
- Textos-base vêm antes do comando. Os de prosa longa têm **numeração de linha na margem** (`1`, `4`, `7`…
  em linhas só com um número, TCE-RJ 2020). Esses números **não são itens**: o item tem texto na mesma
  linha, e os números de margem são múltiplos de 3 que reiniciam a cada página.
- O gabarito usa **C** (certo) e **E** (errado).

## Questões de múltipla escolha (PC-RJ)

- Cada questão começa com um bloco-rótulo `Questão N`, depois o enunciado, o comando ("Com base nessa
  situação hipotética, é correto afirmar que") e as alternativas **A–E**.
- As alternativas chegam coladas no fluxo (`A texto B texto C …`) e quebram em várias linhas e blocos. A
  letra **A** também é artigo ("A manutenção dos utensílios…"), então não dá para separar só por regex.
- **A letra de cada alternativa é um trecho (span) com fonte própria**, diferente da do corpo (no exemplo,
  `TT6483FE2o00` contra `TT6483F82o00`) e fica no início da linha. É o sinal mais confiável para achar o
  começo de cada alternativa. O nome da fonte muda de prova para prova, então o parser compara com a fonte
  predominante do corpo, em vez de fixar um nome.
- Uma questão pode atravessar de uma coluna para a outra.

## Armadilhas de texto

- **Fórmulas matemáticas** saem como glifos ilegíveis (`fሺxሻൌγሺxെ12ሻଶ`). Ficam em blocos próprios,
  fora do alfabeto latino. Regra: caracteres fora de latim e pontuação comum mandam a questão para
  "revisar", e a região vira imagem.
- **Ligaduras**: aparece `ﬁ` (U+FB01). Normalizar o texto com NFKC antes de qualquer regex.
- Alguns PDFs de aviso vêm com as palavras coladas (`Nãoserãoconhecidos`). Não afeta provas e gabaritos.
- Vários PDFs têm identificadores técnicos no topo (`Matriz_577_PF_002_00`, `||Matriz_524_…||`).
  Descartar.

## Gabarito

- É uma **tabela**: uma linha `Item` (ou `Questão`) com os números e, logo abaixo, uma linha `Gabarito` com
  as letras. Os 20 números e as 20 letras ficam **alinhados na mesma posição horizontal** (x), então o
  pareamento deve ser feito pela coordenada, e não pela ordem do texto corrido. A ordem do texto corrido
  muda de arquivo para arquivo.
- Cada linha tem 20 itens. A tabela termina com **linhas de zeros de enchimento** (`0`, sem número ao
  lado), que devem ser ignoradas.
- **`X` = anulada.** Legenda: `Obs.: ( X ) item anulado.` (certo ou errado) ou `(X) questão anulada`
  (múltipla escolha).
- O gabarito traz o órgão, o cargo e o edital no topo.
- O gabarito de **múltipla escolha do PC-RJ avisa** que a prova teve versões com a **ordem das opções
  diferente**, sem identificar a versão de cada candidato, e manda consultar o gabarito individual no site.
  A tabela publicada deve valer para o caderno modelo. **(a confirmar)** contra o caderno `662_PCRJ_001_01`:
  conferir, por amostra, se as respostas fazem sentido jurídico para as questões 1–5.

## Estado dos arquivos

| Prova | Gabarito | Tipo | Estado |
|---|---|---|---|
| `CARGO_2_AGENTE_DE_POLCIA_FEDERAL.PDF` (PF 2021, Agente) | `GAB_DEFINITIVO_APF.pdf` | certo ou errado | par completo. O gabarito tem 120 itens, com 5 anulados (28, 92, 106, 108 e 119). |
| `680_TCERJTECNICO_001_01.PDF` (TCE-RJ 2021, Técnico, específicos) | `GAB_DEFINITIVO_680_TCERJTECNICO_001_01.PDF` | certo ou errado | par completo. O gabarito cobre os itens 61–150, com 4 anulados (68, 76, 89 e 99). |
| `662_PCRJ_001_01.PDF` (PC-RJ 2021, Delegado) | `EDITAL_PCRJ_GABARITO_DEFINITIVO.PDF` | múltipla escolha | par com ressalva (ver acima). A prova tem 100 questões. |
| `680_TCERJTECNICO_CB1_01.PDF` (TCE-RJ 2021, básicos) | não localizado | certo ou errado | só amostra de layout. |
| `CARGO_2.PDF` (TCE-RJ 2020) | não localizado | certo ou errado | só amostra de layout (textos com numeração de linha). |
| `541_DEPEN_CB1_03_SUPER.pdf` (DEPEN 2021, básicos) | não localizado | certo ou errado | só amostra de layout (página A3, número do item em linha própria). |

## Resultado da extração

Medido com `python -m importador.demo` (offline, sem IA), conferindo cada prova com o gabarito oficial:

| Prova | Questões | ok | revisar | Anuladas | Não encontradas |
|---|---|---|---|---|---|
| PF 2021 Agente (certo ou errado) | 120 | 108 | 12 (10%) | 5 (28, 92, 106, 108, 119) | 0 |
| TCE-RJ 2021 Técnico, específicos | 90 | 90 | 0 | 4 (68, 76, 89, 99) | 0 |
| PC-RJ 2021 Delegado (múltipla escolha) | 100 | 70 | 30 (30%) | 3 | 0 |

- **PF**: as 12 em "revisar" são questões de estatística com fórmulas (símbolos que o PDF não traz como texto): é o
  comportamento desejado, a fila de revisão existe para isso. Uma figura recortada (item 65). Gráficos desenhados como
  vetores pequenos (como o do item 77) podem não ser detectados; o texto da questão sai igual.
- **TCE-RJ**: sem pendências.
- **PC-RJ**: as 30 em "revisar" são todas "sem gabarito". O PDF oficial do gabarito definitivo tem uma tabela mais larga
  que a página, e os itens 15–20, 35–40, 55–60, 75–80, 95–100 ficam cortados na fonte (o importador descarta palavras
  cortadas em vez de chutar). O próprio edital avisa que a ordem das alternativas variou entre as versões da prova, então
  o gabarito deve ser conferido antes de confiar nessas respostas.
- O limite do plano (mais de 20% em "revisar" ou questões sumindo sem explicação) **não foi violado** nas provas
  completas (PF 10%, TCE-RJ 0%). O PC-RJ passa de 20% só por causa do defeito do gabarito, e isso aparece no relatório.
- As matérias da PF foram atribuídas por faixas (`--materia`), pois a prova só traz `BLOCO I/II/III`; os limites das
  faixas foram deduzidos do conteúdo das questões (ver `importador/demo.py`).
