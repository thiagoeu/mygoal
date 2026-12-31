"""Utilitários de texto: normalização, hash e detecção de caracteres suspeitos."""

import hashlib
import re
import unicodedata

# Intervalos de caracteres aceitos em texto de prova: latim, grego (letras de fórmulas),
# pontuação geral, moeda, símbolos tipo letra, setas, operadores matemáticos e formas geométricas.
_FAIXAS_OK = (
    (0x0000, 0x024F),
    (0x0370, 0x03FF),
    (0x2000, 0x206F),
    (0x20A0, 0x20CF),
    (0x2100, 0x214F),
    (0x2190, 0x21FF),
    (0x2200, 0x22FF),
    (0x25A0, 0x25FF),
)


def nfkc(s: str) -> str:
    """Normaliza ligaduras (ﬁ → fi) e espaços especiais."""
    return unicodedata.normalize("NFKC", s).replace("\u00ad", "")


def sem_acentos(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def normalizar(s: str) -> str:
    """Minúsculas, sem acentos e com espaços colapsados: base de hashes e comparações."""
    return re.sub(r"\s+", " ", sem_acentos(nfkc(s)).lower()).strip()


def hash_texto(*partes: str) -> str:
    """SHA-256 dos textos normalizados, na ordem dada."""
    return hashlib.sha256("\n".join(normalizar(p) for p in partes).encode("utf-8")).hexdigest()


def hash_arquivo(caminho: str) -> str:
    h = hashlib.sha256()
    with open(caminho, "rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def tem_suspeito(s: str) -> bool:
    """True se o texto tem caracteres de fórmula ilegível, `�` ou uso privado."""
    return any(not any(a <= ord(c) <= b for a, b in _FAIXAS_OK) for c in s)
