"""Parser da Cebraspe (ex-Cespe). Veja as notas de layout em cebraspe.md."""

import csv
import re

import pymupdf

from ..pdf import Bloco, Documento, Linha, juntar_linhas

NOME = "cebraspe"

RE_CABECALHO = re.compile(r"^(?:\S*\d\S*\s+)?CEBRASPE\s*[–-]", re.I)
RE_LIXO = re.compile(r"^\|*\s*Matriz_|^\d{6}_\d{2}N\d+$|^Espaço livre$", re.I)
RE_SECAO = re.compile(r"^-{1,4}\s*(\S.*?)\s*-{1,4}$|^(BLOCO\s+[IVX\d]+)$", re.I)
RE_PROVA = re.compile(r"^(PROVA|CADERNO)\b", re.I)  # títulos que não são matéria
RE_QUESTAO = re.compile(r"^Quest[ãa]o\s+(\d{1,3})\s*$", re.I)
RE_ITEM = re.compile(r"^(\d{1,3})\s+(\S.*)$", re.S)
RE_ALTERNATIVA = re.compile(r"^([A-E])\s+(\S.*)$", re.S)
LETRAS = "ABCDE"


def _titulo_da_secao(bloco: Bloco) -> str | None:
    """Texto do título de seção (`-- CONHECIMENTOS ESPECÍFICOS --`, `BLOCO I`) ou None."""
    texto = bloco.texto
    if len(texto) > 80:
        return None
    m = RE_SECAO.match(texto)
    return (m[1] or m[2]) if m else None


def _numero_aceito(n: int, esperado: int | None, validos: set[int] | None) -> bool:
    """O número só abre um item se seguir a sequência: evita confundir numeração de margem e datas."""
    if esperado is None:
        return n <= 200
    if n == esperado:
        return True
    return n > esperado and n - esperado <= 3 and (validos is None or n in validos)


def _recuada(item: dict, bloco: Bloco, linha: Linha) -> bool:
    """Linha com recuo deslocado em relação ao número do item (parágrafo suspenso): continua o item."""
    ultimo = item["blocos"][-1]
    return (ultimo.pagina, ultimo.coluna) == (bloco.pagina, bloco.coluna) and linha.x0 > item["x"] + 8


def _continua(anterior: Bloco, atual: Bloco) -> bool:
    """O bloco é a continuação do anterior, que foi cortado pela mudança de coluna ou de página."""
    fim_de_coluna = anterior.y1 >= 0.88 * anterior.alt
    inicio_de_coluna = atual.y0 <= 0.15 * atual.alt
    muda_de_lugar = (anterior.pagina, anterior.coluna) != (atual.pagina, atual.coluna)
    terminou = re.search(r"[.?!:;)\"”]$", anterior.texto) is not None
    return fim_de_coluna and inicio_de_coluna and muda_de_lugar and (atual.texto[:1].islower() or not terminou)


def _letra_da_alternativa(linha: Linha) -> str | None:
    """A letra da alternativa é um trecho com fonte própria, diferente da do texto que a segue."""
    primeiro = linha.spans[0].texto.strip()
    if primeiro not in tuple(LETRAS):
        return None
    if len(linha.spans) == 1 or linha.spans[0].fonte != linha.spans[1].fonte:
        return primeiro
    return None


def _separar_alternativas(linhas: list[Linha]) -> tuple[str, dict[str, str]]:
    """Separa o enunciado das alternativas A–E. Usa a fonte da letra; sem ela, tenta pelo texto."""
    for por_fonte in (True, False):
        enunciado: list[str] = []
        alternativas: dict[str, list[str]] = {}
        atual, esperada = None, "A"
        for l in linhas:
            letra, texto = None, ""
            if por_fonte:
                letra = _letra_da_alternativa(l)
                texto = Linha(l.spans[1:]).texto if letra and len(l.spans) > 1 else ""
            else:
                m = RE_ALTERNATIVA.match(l.texto)
                if m:
                    letra, texto = m[1], m[2]
            if letra and letra == esperada:
                atual = letra
                alternativas[letra] = [texto] if texto else []
                esperada = LETRAS[LETRAS.index(letra) + 1] if letra != "E" else "-"
            elif atual:
                alternativas[atual].append(l.texto)
            else:
                enunciado.append(l.texto)
        if alternativas:
            break
    return juntar_linhas(enunciado), {k: juntar_linhas(v) for k, v in alternativas.items()}


def extrair_questoes(doc: Documento, numeros_validos: set[int] | None = None) -> list[dict]:
    """Lê as questões da prova. Cada uma traz `blocos` e `contexto_blocos` (para recortar figuras)."""
    questoes: list[dict] = []
    tem_titulos = any(_titulo_da_secao(b) for b in doc.blocos)
    iniciou = not tem_titulos  # com títulos, o que vem antes de `PROVA OBJETIVA` são instruções
    secao: str | None = None
    contexto: list[dict] = []  # parágrafos do texto-base e do comando: {"bloco", "linhas"}
    item: dict | None = None
    multipla: dict | None = None
    ultimo_foi_item = False
    esperado = min(numeros_validos) if numeros_validos else None

    for b in doc.blocos:
        texto = b.texto
        if RE_CABECALHO.match(texto) or RE_LIXO.match(texto):
            continue
        titulo = _titulo_da_secao(b)
        if titulo:
            if re.search(r"DISCURSIVA", titulo, re.I):
                break
            item = multipla = None
            contexto, ultimo_foi_item, iniciou = [], False, True
            if not RE_PROVA.match(titulo):
                secao = titulo
            continue
        if not iniciou:
            continue
        for i, linha in enumerate(b.linhas):
            lt = linha.texto
            m = RE_QUESTAO.match(lt)
            if m:
                item, ultimo_foi_item = None, False
                multipla = {
                    "numero": int(m[1]), "tipo": "multipla_escolha", "secao": secao,
                    "linhas": [], "blocos": [b], "contexto": None, "contexto_blocos": [],
                }
                questoes.append(multipla)
                continue
            if multipla is not None:
                multipla["linhas"].append(linha)
                if b is not multipla["blocos"][-1]:
                    multipla["blocos"].append(b)
                continue
            m = RE_ITEM.match(lt)
            if m and _numero_aceito(int(m[1]), esperado, numeros_validos):
                n = int(m[1])
                item = {
                    "numero": n, "tipo": "certo_errado", "secao": secao,
                    "linhas": [m[2]], "blocos": [b], "alternativas": None, "x": linha.x0,
                    "contexto_paragrafos": list(contexto), "contexto_blocos": [p["bloco"] for p in contexto],
                }
                questoes.append(item)
                esperado, ultimo_foi_item = n + 1, True
            elif item is not None and ultimo_foi_item and (i > 0 or _recuada(item, b, linha) or _continua(item["blocos"][-1], b)):
                item["linhas"].append(lt)
                if b is not item["blocos"][-1]:
                    item["blocos"].append(b)
            else:
                if ultimo_foi_item:
                    item, contexto, ultimo_foi_item = None, [], False
                if i == 0 or not contexto:
                    contexto.append({"bloco": b, "linhas": [lt]})
                else:
                    contexto[-1]["linhas"].append(lt)

    bases: dict[str, str] = {}  # "2A1-I" -> texto-base, para comandos como "com relação ao texto 2A1-I"
    for q in questoes:
        if q["tipo"] == "certo_errado":
            q["enunciado"] = juntar_linhas(q.pop("linhas"))
            paragrafos = [juntar_linhas(p["linhas"]) for p in q.pop("contexto_paragrafos")]
            m = re.match(r"Texto\s+(\S+)", paragrafos[0]) if paragrafos else None
            if m and len(paragrafos) > 1:
                bases.setdefault(m[1], "\n\n".join(paragrafos[:-1]))  # o último parágrafo é o comando
            elif paragrafos:
                ref = re.search(r"texto\s+(\d\w*-[IVX]+)", " ".join(paragrafos))
                if ref and ref[1] in bases:
                    paragrafos.insert(0, bases[ref[1]])
            q["contexto"] = "\n\n".join(paragrafos) or None
        else:
            q["enunciado"], q["alternativas"] = _separar_alternativas(q.pop("linhas"))
    return questoes


def ler_gabarito(caminho: str, secao: str | None = None) -> dict[int, str]:  # `secao` não se aplica à Cebraspe
    """Lê o gabarito definitivo: {número: letra}. `X` = anulada. Aceita PDF ou CSV `numero,resposta`."""
    if caminho.lower().endswith(".csv"):
        with open(caminho, newline="", encoding="utf-8") as f:
            return {
                int(l[0]): l[1].strip().upper()
                for l in csv.reader(f)
                if len(l) > 1 and l[0].strip().isdigit() and l[1].strip()
            }
    resultado: dict[int, str] = {}
    for pagina in pymupdf.open(caminho):
        borda = pagina.rect.x1
        # palavras cortadas pela borda da página (tabelas largas demais) não são confiáveis
        palavras = [w for w in pagina.get_text("words") if w[2] <= borda]
        topo = min((w[1] for w in palavras if re.fullmatch(r"GABARITOS?", w[4])), default=0)
        numeros = [(w[0], w[1], int(w[4])) for w in palavras if w[1] >= topo and re.fullmatch(r"\d{1,3}", w[4]) and int(w[4]) >= 1]
        letras = [(w[0], w[1], w[4]) for w in palavras if w[1] >= topo and re.fullmatch(r"[A-EX]", w[4])]
        pares = []
        for i, (nx, ny, _) in enumerate(numeros):
            for j, (lx, ly, _) in enumerate(letras):
                dx, dy = lx - nx, ly - ny
                if 3 <= dy <= 25 and abs(dx) <= 6:  # tabela horizontal: a letra está logo abaixo do número
                    pares.append((abs(dx) + 0.1 * dy, i, j))
                elif abs(dy) <= 3 and dx > 0:  # tabela vertical: a letra está na mesma linha, à direita
                    pares.append((0.1 * dx + abs(dy), i, j))
        usados_n, usadas_l = set(), set()
        for _, i, j in sorted(pares):
            if i in usados_n or j in usadas_l:
                continue
            usados_n.add(i)
            usadas_l.add(j)
            resultado.setdefault(numeros[i][2], letras[j][2])
    return resultado
