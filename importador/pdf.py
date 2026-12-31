"""Leitura de PDF: blocos de texto com posição, em ordem de leitura (coluna a coluna)."""

import re
from collections import Counter
from dataclasses import dataclass, field

import pymupdf

from .texto import nfkc


@dataclass
class Span:
    texto: str
    fonte: str
    x0: float
    y0: float
    x1: float
    y1: float


@dataclass
class Linha:
    spans: list[Span]

    @property
    def texto(self) -> str:
        saida, anterior = "", None
        for s in self.spans:
            t = nfkc(s.texto)
            if anterior is not None and not saida.endswith(" ") and not t.startswith(" ") and s.x0 - anterior.x1 > 1.0:
                saida += " "
            saida += t
            anterior = s
        return saida.strip()

    @property
    def x0(self) -> float:
        return min(s.x0 for s in self.spans)

    @property
    def y0(self) -> float:
        return min(s.y0 for s in self.spans)


@dataclass
class Bloco:
    pagina: int
    coluna: int
    linhas: list[Linha]
    larg: float = 595.0
    alt: float = 842.0
    _texto: str | None = field(default=None, repr=False)

    @property
    def x0(self) -> float:
        return min(s.x0 for l in self.linhas for s in l.spans)

    @property
    def y0(self) -> float:
        return min(s.y0 for l in self.linhas for s in l.spans)

    @property
    def x1(self) -> float:
        return max(s.x1 for l in self.linhas for s in l.spans)

    @property
    def y1(self) -> float:
        return max(s.y1 for l in self.linhas for s in l.spans)

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.x0, self.y0, self.x1, self.y1)

    @property
    def texto(self) -> str:
        if self._texto is None:
            self._texto = juntar_linhas([l.texto for l in self.linhas])
        return self._texto


@dataclass
class Documento:
    caminho: str
    paginas: int
    blocos: list[Bloco]
    tem_texto: bool


def juntar_linhas(linhas: list[str]) -> str:
    """Junta linhas de um parágrafo, desfazendo hifenização de fim de linha."""
    partes: list[str] = []
    for t in linhas:
        if not t:
            continue
        if partes and re.search(r"[a-zà-ú]-$", partes[-1]) and t[:1].islower():
            partes[-1] = partes[-1][:-1] + t
        else:
            partes.append(t)
    return " ".join(partes)


def _fundir_linhas(linhas: list[Linha]) -> list[Linha]:
    """Une linhas que estão na mesma altura (por exemplo, a letra da alternativa e o texto)."""
    saida: list[Linha] = []
    for l in linhas:
        if saida and abs(l.y0 - saida[-1].y0) < 2.5 and l.x0 >= max(s.x1 for s in saida[-1].spans) - 1:
            saida[-1].spans.extend(l.spans)
        else:
            saida.append(Linha(list(l.spans)))
    return saida


RE_ROTULO = re.compile(r"^Quest[ãa]o\s+\d+$")  # nunca é cabeçalho, mesmo no topo da coluna
RE_SO_NUMERO = re.compile(r"^\d{1,3}$")  # número de questão no topo da coluna (rodapés ficam embaixo e continuam sendo removidos)


def _remover_repetidos(blocos: list[Bloco], paginas: int) -> list[Bloco]:
    """Remove cabeçalhos e rodapés: blocos que se repetem na mesma altura em boa parte das páginas."""
    if paginas < 3:
        return blocos
    def na_margem(b: Bloco) -> bool:
        return b.y1 <= 0.08 * b.alt or b.y0 >= 0.93 * b.alt

    chaves = [(round(b.y0 / 5), re.sub(r"\d+", "#", b.texto)) for b in blocos]
    contagem = Counter({c: len({b.pagina for b, k in zip(blocos, chaves) if k == c}) for c in set(chaves)})
    return [
        b for b, c in zip(blocos, chaves)
        if RE_ROTULO.match(b.texto.strip()) or (RE_SO_NUMERO.match(b.texto.strip()) and b.y0 < 0.5 * b.alt) or not na_margem(b) or contagem[c] < max(3, paginas * 0.5) or len(b.texto) > 120
    ]


def ler_documento(caminho: str) -> Documento:
    pdf = pymupdf.open(caminho)
    blocos: list[Bloco] = []
    for n, pagina in enumerate(pdf):
        larg, alt = pagina.rect.width, pagina.rect.height
        for b in pagina.get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            linhas = []
            for l in b["lines"]:
                spans = [
                    Span(s["text"], s["font"], *s["bbox"]) for s in l["spans"] if s["text"].strip()
                ]
                if spans:
                    linhas.append(Linha(spans))
            if not linhas:
                continue
            bloco = Bloco(n, 0, _fundir_linhas(linhas), larg, alt)
            bloco.coluna = 0 if bloco.x0 < larg / 2 - 5 else 1
            if bloco.texto:
                blocos.append(bloco)
    blocos = _remover_repetidos(blocos, len(pdf))
    blocos.sort(key=lambda b: (b.pagina, b.coluna, b.y0))
    total = sum(len(b.texto) for b in blocos)
    return Documento(caminho, len(pdf), blocos, total >= 50 * max(1, len(pdf)))


def tem_figura(pagina: "pymupdf.Page", retangulo: "pymupdf.Rect", ignorar: list["pymupdf.Rect"] = ()) -> bool:
    """True se há imagem ou desenho vetorial relevante (figura, gráfico, tabela) na região."""
    for info in pagina.get_image_info():
        r = pymupdf.Rect(info["bbox"])
        if r.width >= 20 and r.height >= 20 and r.intersects(retangulo) and not any(r.intersects(i) for i in ignorar):
            return True
    for d in pagina.get_drawings():
        r = d["rect"]
        if r.width >= 20 and r.height >= 20 and r.intersects(retangulo):  # ignora filetes e fundos de rótulo
            return True
    return False


def recortar(pdf: "pymupdf.Document", pagina: int, bbox: tuple[float, float, float, float], destino: str, dpi: int = 150) -> None:
    """Grava como PNG a região `bbox` da página (com uma pequena margem)."""
    p = pdf[pagina]
    r = pymupdf.Rect(*bbox)
    r = pymupdf.Rect(r.x0 - 4, r.y0 - 4, r.x1 + 4, r.y1 + 4) & p.rect
    p.get_pixmap(clip=r, dpi=dpi).save(destino)
