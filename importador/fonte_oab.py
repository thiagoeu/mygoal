"""Converte o dataset aberto `eduagarcia/oab_exams` (Hugging Face) em pastas `prova.json`, prontas para `enviar`.

Uso: python -m importador.fonte_oab <oab_exams.json>   (o JSON é a tabela parquet do dataset exportada com pyarrow)
São provas do Exame de Ordem (FGV/Cebraspe, 2010-2018), 4 alternativas, com gabarito. O dataset não declara licença:
uso pessoal, local. Só entram questões com a área do Direito informada; as demais ficam de fora (matéria desconhecida).
"""

import hashlib
import json
import sys

from .extrair import SAIDA
from .texto import hash_texto
from .validacao import validar

MATERIAS = {
    "CONSTITUTIONAL": "Direito Constitucional", "ADMINISTRATIVE": "Direito Administrativo", "CRIMINAL": "Direito Penal",
    "CRIMINAL-PROCEDURE": "Direito Processual Penal", "CIVIL": "Direito Civil", "CIVIL-PROCEDURE": "Direito Processual Civil",
    "LABOUR": "Direito do Trabalho", "LABOUR-PROCEDURE": "Direito Processual do Trabalho", "TAXES": "Direito Tributário",
    "BUSINESS": "Direito Empresarial", "HUMAN-RIGHTS": "Direitos Humanos", "CONSUMER": "Direito do Consumidor",
    "CHILDREN": "Estatuto da Criança e do Adolescente", "INTERNATIONAL": "Direito Internacional", "ENVIRONMENTAL": "Direito Ambiental",
    "PHILOSOPHY": "Filosofia do Direito", "PHILOSHOPY": "Filosofia do Direito", "ETHICS": "Ética Profissional (OAB)",
}


def converter(linhas: list[dict]) -> list[str]:
    por_exame: dict[str, list[dict]] = {}
    for r in linhas:
        if r.get("question_type") in MATERIAS:
            por_exame.setdefault(r["exam_id"], []).append(r)
    criadas = []
    for exame, rs in sorted(por_exame.items()):
        questoes = []
        for r in sorted(rs, key=lambda r: r["question_number"]):
            alt = dict(zip(r["choices"]["label"], r["choices"]["text"]))
            item = {
                "numero": r["question_number"], "tipo": "multipla_escolha", "materia": MATERIAS[r["question_type"]],
                "enunciado": r["question"].strip(), "alternativas": alt, "anulada": bool(r["nullified"]), "ocr": False,
                "gabarito": None if r["nullified"] else r["answerKey"], "imagens": [], "texto": None,
            }
            item["status"], item["motivo_revisao"] = validar(item)
            item["hash"] = hash_texto("", item["enunciado"], *[f"{k}:{v}" for k, v in alt.items()])
            questoes.append(item)
        nome = f"oab-{exame}"
        pasta = SAIDA / nome
        pasta.mkdir(parents=True, exist_ok=True)
        dados = {
            "prova": {
                "banca": "oab", "orgao": f"OAB - Exame de Ordem {exame}", "cargo": "Bacharel em Direito", "ano": int(rs[0]["exam_year"]),
                "tipo": "Múltipla escolha A-D; dataset aberto eduagarcia/oab_exams (Hugging Face, licença não declarada)",
                "arquivo": f"hf:eduagarcia/oab_exams:{exame}", "arquivo_hash": hashlib.sha256(f"hf:oab_exams:{exame}".encode()).hexdigest(),
            },
            "textos": [], "questoes": questoes, "relatorio": {"total": len(questoes)},
        }
        (pasta / "prova.json").write_text(json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8")
        criadas.append(nome)
    return criadas


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as f:
        nomes = converter(json.load(f))
    print(f"{len(nomes)} provas em {SAIDA}: " + " ".join(nomes))
