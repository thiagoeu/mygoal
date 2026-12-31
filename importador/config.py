"""Configuração: lê importador/.env (se existir); variáveis do sistema têm prioridade."""

import os
from pathlib import Path


def carregar_env(caminho: Path = Path(__file__).parent / ".env") -> None:
    if not caminho.is_file():
        return
    for linha in caminho.read_text(encoding="utf-8").splitlines():
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            k, v = linha.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip("\"'"))


def exigir(*nomes: str) -> list[str]:
    carregar_env()
    faltando = [n for n in nomes if not os.environ.get(n)]
    if faltando:
        raise SystemExit(f"erro: defina {', '.join(faltando)} em importador/.env (veja .env.example)")
    return [os.environ[n] for n in nomes]
