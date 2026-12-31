# Importador de provas

Transforma o PDF de uma prova e o PDF (ou CSV) do gabarito oficial em questões na sua conta. **Roda local, sem IA,
sem token e sem custo**: a extração é determinística (a mesma entrada dá sempre a mesma saída) e o que for duvidoso vai
para a fila de revisão da plataforma.

## Instalação

```bash
python -m venv .venv
.venv/Scripts/activate        # Linux/macOS: source .venv/bin/activate
pip install -r importador/requirements.txt
cp importador/.env.example importador/.env   # preencha (veja abaixo)
```

Variáveis em `importador/.env` (nunca vá para o git): `SUPABASE_URL`, `SUPABASE_ANON_KEY` (a chave **anon**, nunca a
`service_role`), `IMPORTADOR_EMAIL` e `IMPORTADOR_SENHA` (a sua conta na plataforma; criada no primeiro `enviar` se não
existir e se o projeto não exigir confirmação por e-mail).

## Uso

```bash
# 1. extrair (offline): gera importador/saida/<nome>/prova.json e imagens/
python -m importador extrair prova.pdf gabarito.pdf --banca cebraspe \
    --orgao "Polícia Federal" --cargo "Agente" --ano 2021 --materia 1-24="Língua Portuguesa" --materia 25-27="Direito Administrativo"
# 2. enviar para a sua conta (repetir o envio não duplica nada)
python -m importador enviar <nome>
# atalho: extrai as provas de exemplo de importador/provas/
python -m importador.demo
```

Bancas de múltipla escolha (`fgv`, `fcc`, `vunesp`, `ibfc`, `aocp`) usam o parser genérico (`bancas/multipla.md`). Se o PDF do gabarito
traz vários cargos ou tipos, use `--secao-gabarito "<título do bloco>"`.

- `--materia FAIXA=NOME` define a matéria por faixa de números e vale mais que o cabeçalho da prova. Sem ela, usa-se o
  cabeçalho (`-- LÍNGUA PORTUGUESA --`, com `apelidos.json` para os nomes canônicos); sem nenhum dos dois, a questão vai
  para "revisar" com "matéria não identificada".
- O relatório mostra total, "ok", "para revisar" (com o motivo), anuladas e números que sumiram.
- PDF escaneado: precisa de OCR (`pip install ocrmypdf` + Tesseract com português). Sem ele, o comando para com uma
  mensagem e não gera nada; com ele, tudo vai para "revisar".
- O gabarito pode ser o PDF oficial ou um CSV `numero,resposta` (`X` = anulada).

## Adicionar uma banca

1. Crie `importador/bancas/<banca>.py` com `extrair_questoes(doc, numeros_validos)` e `ler_gabarito(caminho)`
   (copie a assinatura de `cebraspe.py`) e anote o layout em `<banca>.md`.
2. Registre em `importador/bancas/__init__.py`.
3. Teste com fixtures sintéticas e com uma prova real; meça quantas ficam em "revisar" antes de confiar.

## Testes

`pytest importador` (o teste com a prova real é pulado se o PDF não estiver em `importador/provas/`).
Os PDFs não vão para o git; veja `importador/provas/LEIA-ME.md` para as fontes.

## Classificar por assunto (opcional)

`python -m importador classificar` sugere o assunto (tópico do edital) das questões "sem assunto", sem nunca mexer no que
você já confirmou na tela. Funciona com **qualquer endpoint compatível com a API da OpenAI** (Ollama, LM Studio, OpenAI,
OpenRouter…): basta trocar as variáveis em `importador/.env`.

```
LLM_BASE_URL=http://localhost:11434/v1   # ex.: Ollama local, sem custo
LLM_API_KEY=                              # vazio para modelos locais
EMBED_MODEL=nomic-embed-text              # embeddings (camada 1)
LLM_MODEL=                                # opcional (camada 2): só é consultado quando a similaridade fica abaixo do limiar
```

Como decide: (1) compara a questão com os tópicos da matéria dela (e com as questões que você já confirmou, que servem de
exemplos); se a similaridade passa do limiar (`--limiar`, padrão 0,55), grava como **sugerido**; (2) se `LLM_MODEL` estiver
definido, o modelo só vê as questões abaixo do limiar e só pode responder com um número da lista de tópicos (qualquer outra
resposta é descartada). Os embeddings ficam em cache (`importador/cache/`), então repetir não gasta nada.
Você confirma ou troca o assunto na tela **Questões**.

**Calibração:** o limiar 0,55 é um ponto de partida, **não foi calibrado com questões reais** (ainda não há 50 questões
confirmadas). Depois de confirmar umas 50 na tela, rode `classificar` com `--limiar` diferentes e escolha o que erra pouco.

## Dataset aberto da OAB (Hugging Face)

`importador/fonte_oab.py` converte o dataset `eduagarcia/oab_exams` (Exame de Ordem 2010–2018, 4 alternativas, com gabarito) em
pastas prontas para `enviar`. Exporte a tabela parquet para JSON (`pyarrow`, fora do projeto) e rode
`python -m importador.fonte_oab oab_exams.json`. O dataset não declara licença: uso pessoal e local.
