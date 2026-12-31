"""Comando `extrair`: PDF da prova + gabarito -> saida/<prova>/prova.json (+ imagens). Offline e determinístico."""

import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import pymupdf

from . import pdf as P
from .bancas import BANCAS
from .materias import carregar_apelidos, materia_da_faixa, nome_da_secao, parse_faixas
from .texto import hash_arquivo, hash_texto
from .validacao import numeros_ausentes, validar

SAIDA = Path(__file__).parent / "saida"


class ErroExtracao(Exception):
    pass


def _imagens(pdf, q: dict, pasta: Path, rotulos: dict[int, list]) -> list[str]:
    """Recorta a região da questão nas páginas em que ela tem figura, gráfico ou tabela."""
    nomes = []
    por_pagina: dict[int, list] = {}
    for b in q["blocos"]:
        por_pagina.setdefault(b.pagina, []).append(b)
    for pag, bs in sorted(por_pagina.items()):
        bs = [b for b in bs if not P.RE_ROTULO.match(b.texto.strip())] or bs  # o banner "Questão N" é imagem, não figura
        bbox = (min(b.x0 for b in bs), min(b.y0 for b in bs), max(b.x1 for b in bs), max(b.y1 for b in bs))
        # a figura costuma ficar logo abaixo do texto: amplia a região até o próximo bloco da coluna
        bbox = (bbox[0], bbox[1], bbox[2], bbox[3] + 40)
        if P.tem_figura(pdf[pag], pymupdf.Rect(*bbox), rotulos.get(pag, [])):
            nome = f"q{q['numero']:03d}-p{pag + 1}.png"
            pasta.mkdir(parents=True, exist_ok=True)
            P.recortar(pdf, pag, bbox, str(pasta / nome))
            nomes.append(nome)
    return nomes


def extrair(
    prova: str, gabarito: str, banca: str, orgao: str, cargo: str, ano: int,
    tipo: str | None = None, faixas: list[str] | None = None, saida: Path = SAIDA, nome: str | None = None,
    secao_gabarito: str | None = None,
) -> dict:
    modulo = BANCAS.get(banca.lower())
    if modulo is None:
        raise ErroExtracao(f"banca '{banca}' não suportada. Disponíveis: {', '.join(sorted(BANCAS))}")
    for caminho in (prova, gabarito):
        if not Path(caminho).is_file():
            raise ErroExtracao(f"arquivo não encontrado: {caminho}")

    doc = P.ler_documento(prova)
    ocr = not doc.tem_texto
    if ocr:
        if not shutil.which("ocrmypdf"):
            raise ErroExtracao(
                "o PDF não tem camada de texto (parece escaneado). Instale o OCR (`pip install ocrmypdf` + Tesseract com o idioma "
                "português) e rode de novo; nada foi gerado"
            )
        with tempfile.TemporaryDirectory() as tmp:
            lido = str(Path(tmp) / "ocr.pdf")
            subprocess.run(["ocrmypdf", "--force-ocr", "-l", "por", prova, lido], check=True, capture_output=True)
            doc = P.ler_documento(lido)
    gab = modulo.ler_gabarito(gabarito, secao_gabarito)
    questoes = modulo.extrair_questoes(doc, set(gab))
    if not questoes:
        raise ErroExtracao("nenhuma questão encontrada na prova (a banca/layout confere com o PDF?)")

    apelidos, faixas_m = carregar_apelidos(), parse_faixas(faixas or [])
    nome = nome or Path(prova).stem
    pasta_img = saida / nome / "imagens"
    pdf = pymupdf.open(prova)
    rotulos: dict[int, list] = {}  # banners "Questão N" são imagens, mas não são figuras da questão
    for b in doc.blocos:
        if P.RE_ROTULO.match(b.texto.strip()):
            rotulos.setdefault(b.pagina, []).append(pymupdf.Rect(b.x0 - 6, b.y0 - 6, b.x1 + 6, b.y1 + 6))

    textos: dict[str, dict] = {}
    saida_q = []
    for q in questoes:
        n = q["numero"]
        materia = materia_da_faixa(n, faixas_m)
        if not materia and q["secao"] and not re.match(r"^BLOCO\b", q["secao"], re.I):
            materia = nome_da_secao(q["secao"], apelidos)
        letra = gab.get(n)
        anulada = letra == "X"
        item = {
            "numero": n, "tipo": q["tipo"], "materia": materia, "enunciado": q["enunciado"],
            "contexto": q.get("contexto"), "alternativas": q.get("alternativas") or {},
            "gabarito": None if anulada else letra, "anulada": anulada, "ocr": ocr,
        }
        item["status"], item["motivo_revisao"] = validar(item)
        item["imagens"] = _imagens(pdf, q, pasta_img, rotulos)
        texto = None
        if item["contexto"]:
            texto = hash_texto(item["contexto"])[:16]
            textos.setdefault(texto, {"chave": texto, "conteudo": item.pop("contexto")})
        item.pop("contexto", None)
        item["texto"] = texto
        extras = [f"{k}:{v}" for k, v in item["alternativas"].items()]
        item["hash"] = hash_texto(textos[texto]["conteudo"] if texto else "", item["enunciado"], *extras)
        saida_q.append(item)

    ausentes = numeros_ausentes([q["numero"] for q in saida_q], set(gab))
    por_motivo: dict[str, int] = {}
    for q in saida_q:
        if q["status"] == "revisar":
            por_motivo[q["motivo_revisao"]] = por_motivo.get(q["motivo_revisao"], 0) + 1
    revisar = sum(por_motivo.values())
    resultado = {
        "prova": {
            "banca": banca.lower(), "orgao": orgao, "cargo": cargo, "ano": ano,
            "tipo": tipo or ("Certo/Errado" if saida_q[0]["tipo"] == "certo_errado" else "Múltipla escolha"),
            "arquivo": Path(prova).name, "arquivo_hash": hash_arquivo(prova),
        },
        "textos": list(textos.values()),
        "questoes": saida_q,
        "relatorio": {
            "total": len(saida_q), "ok": len(saida_q) - revisar, "revisar": revisar, "motivos": por_motivo,
            "anuladas": sum(q["anulada"] for q in saida_q), "ausentes": ausentes,
            "imagens": sum(len(q["imagens"]) for q in saida_q),
        },
    }
    (saida / nome).mkdir(parents=True, exist_ok=True)
    (saida / nome / "prova.json").write_text(json.dumps(resultado, ensure_ascii=False, indent=1), encoding="utf-8")
    return resultado


def imprimir_relatorio(r: dict, destino) -> None:
    rel = r["relatorio"]
    print(f"{r['prova']['orgao']} / {r['prova']['cargo']} ({r['prova']['ano']}): {rel['total']} questões", file=destino)
    print(f"  ok: {rel['ok']}   para revisar: {rel['revisar']}   anuladas: {rel['anuladas']}   imagens: {rel['imagens']}", file=destino)
    for motivo, n in rel["motivos"].items():
        print(f"  - {n} x {motivo}", file=destino)
    if rel["ausentes"]:
        print(f"  ATENÇÃO: números não encontrados na prova: {rel['ausentes']}", file=destino)


def rodar(args) -> int:
    try:
        r = extrair(args.prova, args.gabarito, args.banca, args.orgao, args.cargo, args.ano, args.tipo, args.materia, nome=args.nome, secao_gabarito=args.secao_gabarito)
    except (ErroExtracao, ValueError) as e:
        print(f"erro: {e}", file=sys.stderr)
        return 1
    imprimir_relatorio(r, sys.stdout)
    return 0
