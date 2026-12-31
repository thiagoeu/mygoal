"""Atribuição de matéria: cabeçalho da prova, apelidos e faixas informadas pelo usuário."""

import json
import re
from pathlib import Path

from .texto import normalizar

APELIDOS_PADRAO = Path(__file__).parent / "apelidos.json"


def carregar_apelidos(caminho: Path | None = None) -> dict[str, str]:
    """Mapa {cabeçalho normalizado: nome da matéria}."""
    dados = json.loads((caminho or APELIDOS_PADRAO).read_text(encoding="utf-8"))
    return {normalizar(k): v for k, v in dados.items()}


def nome_da_secao(cabecalho: str, apelidos: dict[str, str]) -> str:
    """Nome da matéria para um cabeçalho de seção: apelido conhecido ou o próprio texto em título."""
    limpo = re.sub(r"[-–—_*]+", " ", cabecalho).strip()
    chave = normalizar(limpo)
    return apelidos.get(chave) or " ".join(
        p.lower() if p.lower() in {"de", "da", "do", "das", "dos", "e"} else p.capitalize() for p in limpo.split()
    )


def parse_faixas(especificacoes: list[str]) -> list[tuple[int, int, str]]:
    """Converte ["1-10=Português", "11=Informática"] em [(1, 10, "Português"), (11, 11, "Informática")]."""
    faixas = []
    for esp in especificacoes:
        m = re.fullmatch(r"\s*(\d+)(?:\s*-\s*(\d+))?\s*=\s*(.+?)\s*", esp)
        if not m:
            raise ValueError(f"faixa inválida: {esp!r} (use o formato 1-10=Português)")
        ini, fim = int(m[1]), int(m[2] or m[1])
        if fim < ini:
            raise ValueError(f"faixa inválida: {esp!r} (o fim é menor que o início)")
        faixas.append((ini, fim, m[3]))
    return faixas


def materia_da_faixa(numero: int, faixas: list[tuple[int, int, str]]) -> str | None:
    for ini, fim, nome in faixas:
        if ini <= numero <= fim:
            return nome
    return None
