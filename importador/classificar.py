"""Comando `classificar`: sugere o assunto (tópico) das questões "sem assunto". Opcional; a sugestão nunca é definitiva.

Camadas: (1) similaridade de embeddings entre a questão e os tópicos da matéria dela (mais as questões que você já
confirmou, usadas como exemplos); (2) se LLM_MODEL estiver definido, só para as abaixo do limiar, o modelo escolhe
um número da lista de tópicos. O resultado entra como "sugerido"; o que você confirmou na tela não é tocado.
"""

import os
import re
import sys

import numpy as np

from .config import carregar_env

LIMIAR_PADRAO = 0.55  # ponto de partida; calibre com as suas questões confirmadas (README)


def sugerir(vq: np.ndarray, vt: np.ndarray, ve: np.ndarray | None = None, ids_e: list[int] | None = None, limiar: float = LIMIAR_PADRAO):
    """Índice do tópico mais parecido e a similaridade. Exemplos confirmados (`ve`, tópico em `ids_e`) também votam."""
    pontos = vt @ vq
    if ve is not None and len(ve):
        for k, s in zip(ids_e, ve @ vq):
            pontos[k] = max(pontos[k], s)
    melhor = int(np.argmax(pontos))
    return (melhor if pontos[melhor] >= limiar else None), float(pontos[melhor])


def escolha_do_llm(resposta: str, n_topicos: int) -> int | None:
    """Aceita só um número inteiro entre 1 e n da lista; qualquer outra coisa é descartada."""
    m = re.fullmatch(r"\s*(\d+)\s*\.?\s*", resposta or "")
    return int(m[1]) - 1 if m and 1 <= int(m[1]) <= n_topicos else None


def _texto(q: dict) -> str:
    return q["enunciado"][:1500] + " " + " ".join((q["alternativas"] or {}).values())[:800]


def classificar(c, limiar: float, usar_llm: bool) -> dict:
    from . import llm

    topicos = c.table("topicos").select("id,materia_id,nome").execute().data
    qs = c.table("questoes").select("id,materia_id,topico_id,assunto_confirmado,enunciado,alternativas").not_.is_("materia_id", "null").execute().data
    por_materia: dict[str, list[dict]] = {}
    for t in topicos:
        por_materia.setdefault(t["materia_id"], []).append(t)
    pendentes = [q for q in qs if not q["assunto_confirmado"] and q["materia_id"] in por_materia]
    conf = [q for q in qs if q["assunto_confirmado"] and q["topico_id"]]
    r = {"sugeridas": 0, "llm": 0, "sem_sugestao": 0, "ignoradas_confirmadas": len(conf)}
    if not pendentes:
        return r
    ve_all = llm.embeddings([_texto(q) for q in conf]) if conf else np.zeros((0, 1))
    for mid, ts in por_materia.items():
        do_grupo = [q for q in pendentes if q["materia_id"] == mid]
        if not do_grupo:
            continue
        vt = llm.embeddings([t["nome"] for t in ts])
        idx = {t["id"]: k for k, t in enumerate(ts)}
        ex = [(k, i) for i, q in enumerate(conf) if q["materia_id"] == mid and (k := idx.get(q["topico_id"])) is not None]
        ve = ve_all[[i for _, i in ex]] if ex else None
        vqs = llm.embeddings([_texto(q) for q in do_grupo])
        for q, vq in zip(do_grupo, vqs):
            k, _ = sugerir(vq, vt, ve, [k for k, _ in ex], limiar)
            if k is None and usar_llm:
                lista = "\n".join(f"{n + 1}. {t['nome']}" for n, t in enumerate(ts))
                k = escolha_do_llm(llm.perguntar(f"Escolha o assunto da questão. Responda só com o número.\n\n{lista}\n\nQuestão: {_texto(q)}"), len(ts))
                r["llm"] += k is not None
            if k is None:
                r["sem_sugestao"] += 1
                continue
            c.table("questoes").update({"topico_id": ts[k]["id"], "assunto_confirmado": False}).eq("id", q["id"]).eq("assunto_confirmado", False).execute()
            r["sugeridas"] += 1
    return r


def rodar(args) -> int:
    carregar_env()
    faltando = [n for n in ("LLM_BASE_URL", "EMBED_MODEL") if not os.environ.get(n)]
    if faltando:
        print(f"erro: defina {', '.join(faltando)} em importador/.env (qualquer endpoint compatível com a API da OpenAI; veja o README)", file=sys.stderr)
        return 1
    from .enviar import _cliente

    c, _ = _cliente()
    r = classificar(c, args.limiar, bool(os.environ.get("LLM_MODEL")) and not args.sem_llm)
    print(f"{r['sugeridas']} assuntos sugeridos ({r['llm']} pelo modelo de linguagem), {r['sem_sugestao']} sem sugestão; {r['ignoradas_confirmadas']} confirmados mantidos")
    return 0
