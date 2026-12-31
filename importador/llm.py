"""Cliente mínimo para qualquer endpoint compatível com a API da OpenAI (/embeddings e /chat/completions).

Trocar de fornecedor = trocar LLM_BASE_URL, LLM_API_KEY, EMBED_MODEL e LLM_MODEL. Só usa a biblioteca padrão.
Os embeddings ficam num cache SQLite (modelo + hash do texto), então rodar de novo não gasta nada.
"""

import hashlib
import json
import os
import sqlite3
import urllib.request
from pathlib import Path

import numpy as np

CACHE = Path(__file__).parent / "cache" / "embeddings.sqlite"


def _post(caminho: str, corpo: dict) -> dict:
    base = os.environ["LLM_BASE_URL"].rstrip("/")
    cab = {"Content-Type": "application/json"}
    if os.environ.get("LLM_API_KEY"):
        cab["Authorization"] = f"Bearer {os.environ['LLM_API_KEY']}"
    req = urllib.request.Request(f"{base}{caminho}", json.dumps(corpo).encode(), cab)
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def embeddings(textos: list[str], cache: Path = CACHE, lote: int = 64) -> np.ndarray:
    """Vetores normalizados (um por texto). Só chama o endpoint para o que não está no cache."""
    modelo = os.environ["EMBED_MODEL"]
    cache.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(cache)
    db.execute("create table if not exists emb (modelo text, hash text, vetor text, primary key (modelo, hash))")
    chaves = [hashlib.sha256(t.encode()).hexdigest() for t in textos]
    achados = {h: json.loads(v) for h, v in db.execute(f"select hash, vetor from emb where modelo=? and hash in ({','.join('?' * len(chaves))})", [modelo, *chaves])} if chaves else {}
    faltam = [(h, t) for h, t in dict(zip(chaves, textos)).items() if h not in achados]
    for i in range(0, len(faltam), lote):
        parte = faltam[i : i + lote]
        resp = _post("/embeddings", {"model": modelo, "input": [t for _, t in parte]})
        for (h, _), item in zip(parte, sorted(resp["data"], key=lambda d: d["index"])):
            achados[h] = item["embedding"]
            db.execute("insert or replace into emb values (?,?,?)", (modelo, h, json.dumps(item["embedding"])))
    db.commit()
    db.close()
    m = np.array([achados[h] for h in chaves], dtype=float).reshape(len(chaves), -1)
    return m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-12)


def perguntar(prompt: str) -> str:
    resp = _post("/chat/completions", {"model": os.environ["LLM_MODEL"], "temperature": 0, "messages": [{"role": "user", "content": prompt}]})
    return resp["choices"][0]["message"]["content"]
