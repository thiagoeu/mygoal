"""Comando `enviar`: grava o resultado de `extrair` na conta do usuário (Supabase, só com a chave anon + login)."""

import json
import mimetypes
import sys
import uuid
from pathlib import Path

from .config import exigir
from .extrair import SAIDA

BUCKET = "questoes-img"


def _gabarito_valido(q: dict) -> str | None:
    """O banco exige que o gabarito exista entre as alternativas; questão incompleta vai para a revisão sem ele."""
    g = q["gabarito"]
    if q["tipo"] == "multipla_escolha" and g and g not in (q["alternativas"] or {}):
        return None
    return g


def _cliente():
    from supabase import create_client

    url, chave, email, senha = exigir("SUPABASE_URL", "SUPABASE_ANON_KEY", "IMPORTADOR_EMAIL", "IMPORTADOR_SENHA")
    c = create_client(url, chave)
    try:
        sessao = c.auth.sign_in_with_password({"email": email, "password": senha})
    except Exception:  # primeira vez: cria a conta (no Supabase local não há confirmação por e-mail)
        sessao = c.auth.sign_up({"email": email, "password": senha})
        if sessao.session is None:
            raise SystemExit("erro: a conta foi criada mas exige confirmação por e-mail; confirme e rode de novo")
    return c, sessao.user.id


def enviar(pasta: Path, c=None, uid: str | None = None) -> dict:
    dados = json.loads((pasta / "prova.json").read_text(encoding="utf-8"))
    if c is None:
        c, uid = _cliente()
    p = dados["prova"]
    ja = c.table("provas").select("id").eq("arquivo_hash", p["arquivo_hash"]).execute().data
    if ja:
        return {"prova": "já importada", "questoes": 0, "ignoradas": len(dados["questoes"])}

    existentes = {m["nome"].strip().lower(): m["id"] for m in c.table("materias").select("id,nome").execute().data}
    for nome in {q["materia"] for q in dados["questoes"] if q["materia"]}:
        if nome.strip().lower() not in existentes:
            existentes[nome.strip().lower()] = c.table("materias").insert({"nome": nome}).execute().data[0]["id"]

    prova_id = str(uuid.uuid4())
    c.table("provas").insert({k: p[k] for k in ("banca", "orgao", "cargo", "ano", "tipo", "arquivo_hash")} | {"id": prova_id}).execute()

    textos = {t["chave"]: str(uuid.uuid4()) for t in dados["textos"]}
    if textos:
        c.table("textos").insert(
            [{"id": textos[t["chave"]], "prova_id": prova_id, "conteudo": t["conteudo"]} for t in dados["textos"]]
        ).execute()

    linhas = []
    for q in dados["questoes"]:
        caminhos = []
        for nome in q["imagens"]:
            destino = f"{uid}/{prova_id}/{nome}"
            arquivo = pasta / "imagens" / nome
            c.storage.from_(BUCKET).upload(
                destino, arquivo.read_bytes(), {"content-type": mimetypes.guess_type(nome)[0] or "image/png", "upsert": "true"}
            )
            caminhos.append(destino)
        linhas.append({
            "prova_id": prova_id, "numero": q["numero"], "tipo": q["tipo"], "enunciado": q["enunciado"],
            "alternativas": q["alternativas"] or None, "gabarito": _gabarito_valido(q), "anulada": q["anulada"],
            "status": q["status"], "motivo_revisao": q["motivo_revisao"], "imagens": caminhos, "hash": q["hash"],
            "materia_id": existentes.get(q["materia"].strip().lower()) if q["materia"] else None,
            "texto_id": textos.get(q["texto"]),
        })
    inseridas = 0
    for i in range(0, len(linhas), 100):  # duplicadas (mesmo hash, de outra prova) são ignoradas
        r = c.table("questoes").upsert(linhas[i : i + 100], on_conflict="user_id,hash", ignore_duplicates=True).execute()
        inseridas += len(r.data)
    return {"prova": "importada", "questoes": inseridas, "ignoradas": len(linhas) - inseridas}


def rodar(args) -> int:
    pasta = Path(args.pasta)
    if not pasta.is_dir():
        pasta = SAIDA / args.pasta
    if not (pasta / "prova.json").is_file():
        print(f"erro: {pasta / 'prova.json'} não existe; rode `extrair` antes", file=sys.stderr)
        return 1
    r = enviar(pasta)
    print(f"{pasta.name}: prova {r['prova']}; {r['questoes']} questões novas, {r['ignoradas']} ignoradas (duplicadas)")
    return 0
