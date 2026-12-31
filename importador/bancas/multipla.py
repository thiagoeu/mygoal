"""Parser genérico para bancas de múltipla escolha (FGV, Cesgranrio, Vunesp, FCC, IBFC, AOCP, Quadrix).

Convenções comuns a essas bancas: o número da questão sozinho numa linha, o enunciado em seguida e as
alternativas como `(A) ...` ou `A) ...`. Notas por banca em multipla.md. Questões sem alternativas viram
certo ou errado (Quadrix mistura os dois formatos).
"""

import re

import pymupdf

from ..materias import carregar_apelidos, nome_da_secao
from ..pdf import Bloco, Documento, juntar_linhas
from ..texto import normalizar

RE_NUMERO = re.compile(r"^(?:QUEST[ÃA]O\s+)?(\d{1,3})\s*[.\-–)]?\s*$", re.I)  # número sozinho na linha (FGV, Cesgranrio)
RE_NUMERO_INLINE = re.compile(r"^(\d{1,3})\s*[.)]\s+(\S.*)$")  # "20. texto" (FCC, Vunesp) ou "9) texto" (IBFC)
RE_ALT = re.compile(r"^\(?([A-Ea-e])\)\s*(\S.*)?$|^([A-E])\.\s+(\S.*)$")
RE_INTERVALO = re.compile(r"(?:quest[õo]es|itens)\s+(?:de\s+)?(\d{1,3})\s*(?:a|à|e|ao|até)\s*(\d{1,3})", re.I)
RE_LIXO = re.compile(r"^(?:P[ÁA]GINA\s+\d+|\d+\s*/\s*\d+|(?:TIPO|CADERNO)\b.*|.*\bRASCUNHO\b.*)$", re.I)
LETRAS = "ABCDE"


RE_LIDER = re.compile(
    r"^(?:no[çc][õo]es\s+de|legisla[çc][ãa]o|direito|racioc[ií]nio|matem[áa]tica|inform[áa]tica|portugu[êe]s|l[íi]ngua|"
    r"administra[çc][ãa]o|atualidades|arquivologia|[ée]tica|contabilidade|economia|estat[íi]stica|gest[ãa]o|or[çc]amento|"
    r"controle|[áa]udio|inform[aá]tica|org|princ[íi]pios|rela[çc][õo]es|atendimento|seguridade|previd[êe]ncia)\b", re.I)


def _titulo_de_materia(texto: str, apelidos: dict[str, str], uma_linha: bool) -> str | None:
    """Título de matéria: um apelido conhecido ou uma linha curta, sem pontuação final, que começa como nome de matéria."""
    t = re.sub(r"^(?:M[ÓO]DULO\s+[IVX\d]+|BLOCO\s+[IVX\d]+)\s*[-–:]?\s*", "", texto.strip(), flags=re.I).strip(" -–:")
    if not t or len(t) >= 80:
        return None
    if normalizar(t) in apelidos:
        return apelidos[normalizar(t)]
    if uma_linha and RE_LIDER.match(t) and not t.endswith((".", ",", ";", ":", "?")) and not RE_ALT.match(t):
        return nome_da_secao(t, apelidos)
    return None


RE_NUMERO_SOLTO = re.compile(r"^(\d{1,3})\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ“\"(].*)$")
_RE_ALT_INLINE = re.compile(r"\s(?=\([A-E]\)\s)")


def _fragmentos(t: str) -> list[str]:
    """Alternativas escritas na mesma linha do enunciado ("... (A) x (B) y") viram uma linha cada."""
    return _RE_ALT_INLINE.split(t)


def linha_y1(linha) -> float:
    return max(s_.y1 for s_ in linha.spans)


def extrair_questoes(doc: Documento, numeros_validos: set[int] | None = None) -> list[dict]:
    apelidos = carregar_apelidos()
    questoes: list[dict] = []
    atual: dict | None = None
    esperado = min(numeros_validos) if numeros_validos else 1
    secao: str | None = None
    pendente: list[str] = []  # parágrafos soltos entre uma questão e a próxima (texto-base)
    pendente_blocos: list[Bloco] = []
    base: dict | None = None  # texto-base que vale para um intervalo de questões
    alt_atual: str | None = None
    ultimo_bloco_alt: Bloco | None = None
    ultimo_y1 = 0.0

    def aceito(n: int) -> bool:
        if atual is None and not questoes:
            return n == esperado or (numeros_validos is not None and n in numeros_validos and n - esperado <= 3)
        return n > esperado - 1 and n - esperado <= 3 and (numeros_validos is None or n in numeros_validos)

    # as páginas de instruções antes da primeira questão também têm "a)" e números soltos: começa na 1ª página com "(A)"
    primeira = next((b.pagina for b in doc.blocos if any(re.search(r"\(A\)", l.texto) for l in b.linhas)), 0)
    for b in doc.blocos:
        if b.pagina < primeira:
            continue
        if len(b.linhas) == 1 and b.x0 < 38 and re.fullmatch(r"\d{1,3}", b.linhas[0].texto.strip()):
            continue  # número de linha do texto na margem esquerda (Cesgranrio), não rótulo de questão
        for i, linha in enumerate(b.linhas):
            for k, t in enumerate(_fragmentos(linha.texto.strip())):
                if not t or RE_LIXO.match(t):
                    continue
                m = RE_NUMERO.match(t)
                resto = ""
                if not m:
                    m = RE_NUMERO_INLINE.match(t)
                    resto = m[2] if m else ""
                if not m and i == 0 and k == 0 and (ms := RE_NUMERO_SOLTO.match(t)) and int(ms[1]) == esperado:
                    m, resto = ms, ms[2]  # Cesgranrio: "12 Texto do enunciado..." (só o número esperado, no início do bloco)
                if m and aceito(int(m[1])) and (atual is None or atual["tem_alt"] or int(m[1]) == esperado):
                    n = int(m[1])
                    intervalo = RE_INTERVALO.search(" ".join(pendente))
                    if pendente:
                        base = {"texto": "\n\n".join(pendente), "blocos": list(pendente_blocos), "ate": int(intervalo[2]) if intervalo else n}
                    if base and n > base["ate"]:
                        base = None
                    atual = {
                        "numero": n, "tipo": "multipla_escolha", "secao": secao, "linhas": [], "alternativas": {},
                        "blocos": [b], "contexto": base["texto"] if base else None,
                        "contexto_blocos": list(base["blocos"]) if base else [], "tem_alt": False,
                    }
                    if resto:
                        atual["linhas"].append(resto)
                    questoes.append(atual)
                    pendente, pendente_blocos, alt_atual, ultimo_bloco_alt = [], [], None, None
                    esperado = n + 1
                    continue
                titulo = _titulo_de_materia(t, apelidos, len(b.linhas) == 1)
                if titulo and (atual is None or atual["tem_alt"]):
                    secao = titulo
                    continue
                if atual is None:
                    continue
                ma = RE_ALT.match(t)
                letra = ((ma[1] or ma[3]).upper() if ma else None)
                if ma and ((alt_atual is None and letra == "A") or (alt_atual is not None and LETRAS.index(letra) == LETRAS.index(alt_atual) + 1)):
                    alt_atual = letra
                    atual["alternativas"][alt_atual] = [ma[2] or ma[4] or ""]
                    atual["tem_alt"] = True
                    ultimo_bloco_alt, ultimo_y1 = b, linha_y1(linha)
                    if b not in atual["blocos"]:
                        atual["blocos"].append(b)
                    continue
                if alt_atual and atual["tem_alt"]:
                    colado = b is ultimo_bloco_alt or (
                        ultimo_bloco_alt is not None and (b.pagina, b.coluna) == (ultimo_bloco_alt.pagina, ultimo_bloco_alt.coluna)
                        and 0 <= min(s_.y0 for s_ in linha.spans) - ultimo_y1 < 6
                    )
                    if colado or alt_atual != "E":
                        atual["alternativas"][alt_atual].append(t)
                        ultimo_bloco_alt, ultimo_y1 = b, linha_y1(linha)
                    else:  # depois da última alternativa, outro bloco: texto-base da(s) próxima(s) questão(ões)
                        if not pendente_blocos or pendente_blocos[-1] is not b:
                            pendente.append(t)
                            pendente_blocos.append(b)
                        else:
                            pendente[-1] += " " + t
                    continue
                atual["linhas"].append(t)
                if b not in atual["blocos"]:
                    atual["blocos"].append(b)

    for q in questoes:
        q["enunciado"] = juntar_linhas(q.pop("linhas"))
        alts = {k: juntar_linhas(v) for k, v in q.pop("alternativas").items()}
        q.pop("tem_alt")
        q["alternativas"] = alts  # incompleta? a validação manda para a revisão
    return questoes


_RE_PAR = re.compile(r"^(\d{1,3})\s*[-–:.]?\s*(?:LETRA\s+)?([A-EX*]|ANULAD[AO])\s*$", re.I)
_RE_CAB_TIPO = re.compile(r"\bTIPO\s*\d|\bCADERNO\b|\bGABARITO\b.*\b(?:PRELIMINAR)\b", re.I)


def _letra(s: str) -> str:
    s = s.upper()
    return "X" if s in ("*", "X") or s.startswith("ANULAD") else s


def ler_gabarito(caminho: str, secao: str | None = None) -> dict[int, str]:
    """Gabarito em PDF: linhas `N - X` ou grade (uma fileira de números e, abaixo, a das letras).

    `secao`: regex do título do bloco desejado quando o arquivo traz vários cargos/tipos (ex.: `Técnico Administrativo - TIPO 1`).
    `*` ou `ANULADA` = anulada (X).
    """
    linhas: list[str] = []
    for pagina in pymupdf.open(caminho):
        linhas += [l.strip() for l in pagina.get_text().splitlines() if l.strip()]
    if secao:
        alvo = re.compile(secao.replace(" ", r"\s+"), re.I)
        ini = next((i for i, l in enumerate(linhas) if alvo.search(re.sub(r"\s+", " ", l))), None)
        if ini is None:
            raise ValueError(f"seção do gabarito não encontrada: {secao!r}")
        freq = {l: linhas.count(l) for l in set(linhas)}
        # a seção termina no próximo título (linha longa e única, que não é entrada do gabarito)
        fim = next((j for j in range(ini + 1, len(linhas)) if len(linhas[j]) >= 25 and freq[linhas[j]] == 1 and not _RE_PAR.match(linhas[j]) and not alvo.search(linhas[j])), len(linhas))
        linhas = linhas[ini:fim]
    res: dict[int, str] = {}
    nums: list[int] = []
    letras: list[str] = []

    def fechar():
        nonlocal nums, letras
        if nums and len(nums) == len(letras):  # grade: fileira de números seguida da fileira de letras
            for n, l in zip(nums, letras):
                res.setdefault(n, l)
        nums, letras = [], []

    for l in linhas:
        m = _RE_PAR.match(l)
        if m:
            fechar()
            res.setdefault(int(m[1]), _letra(m[2]))
        elif re.fullmatch(r"\d{1,3}", l):
            if letras:
                fechar()
            nums.append(int(l))
        elif re.fullmatch(r"[A-EX*]|ANULAD[AO]", l, re.I) and nums:
            letras.append(_letra(l))
        else:
            fechar()
    fechar()
    return res
