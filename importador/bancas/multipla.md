# Parser genérico de múltipla escolha (`multipla.py`)

Atende FGV, FCC, Vunesp, IBFC, AOCP e Cesgranrio, verificados em provas reais (registradas em `bancas/__init__.py`, que também registra Quadrix, ainda sem suporte confiável).

## O que ele faz
- Lê o PDF por linhas. O número da questão é uma linha só com o número (`1`), ou `1.`/`1)` seguido do texto.
- Só aceita números sequenciais (até +3) e presentes no gabarito, para não confundir "20." dentro de um enunciado com uma questão.
- Alternativas `(A)`, `A)`, `a)` ou `A.`, sempre em sequência a partir de A. Aceita 4 (A–D: IBFC, Vunesp) ou 5 (A–E).
- Texto depois da última alternativa, em outro bloco, vira texto-base da questão seguinte (texto compartilhado).
- Alternativas na mesma linha do enunciado (`... (A) x (B) y`) são separadas em uma por linha.
- Páginas antes da primeira com `(A)` (instruções da prova) e números soltos na margem esquerda (numeração das linhas do texto, Cesgranrio) são ignorados.
- Figuras são recortadas como imagens, como no Cebraspe.

## Gabarito (`ler_gabarito(caminho, secao=None)`)
- Linhas `N - X` (`001 - C`) ou grade (uma fileira de números, e abaixo a das letras).
- `*`, `X` ou `ANULADA` = anulada.
- `secao` (flag `--secao-gabarito`): regex do título do bloco quando o PDF traz vários cargos/tipos. Sem `secao`, vale a **primeira** ocorrência de cada número — nos gabaritos da FCC isso é o caderno Tipo 1.

## Matérias
A detecção por cabeçalho só acerta o começo da prova (os cabeçalhos seguintes costumam não existir no PDF). Por isso `demo.py` fixa as faixas (`--materia 1-10=Língua Portuguesa ...`) conferindo os enunciados. Faixas de matéria são julgamento, não dado oficial: a fila de revisão e a edição permitem corrigir.

## Limites conhecidos
- Fórmulas e frações em coluna (ex.: TRT-9 questões 18–21) embaralham a leitura. A validação manda para a revisão (`alternativas incompletas` / `alternativa colada na questão seguinte`).
- Quadrix mistura Certo/Errado e múltipla escolha e **não funciona** ainda.
- Cesgranrio: o gabarito traz 5 versões do caderno (ordem das alternativas muda); vale a primeira, que é a do caderno "GABARITO 1" baixado. As faixas de matéria saem do próprio gabarito.
- Provas com vários cadernos no mesmo PDF (AOCP): o parser pega a primeira ocorrência de cada número, que é o Tipo 01; confira com o gabarito da "PROVA 1".
