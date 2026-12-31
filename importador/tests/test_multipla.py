"""Parser genérico de múltipla escolha: PDF sintético (sem depender das provas reais) e a validação das alternativas."""
import json


import pymupdf

from importador.bancas import multipla
from importador.pdf import ler_documento
from importador.validacao import validar


def _pdf(caminho, linhas):
    doc = pymupdf.open()
    p = doc.new_page()
    for i, t in enumerate(linhas):
        p.insert_text((40, 60 + 18 * i), t, fontsize=10)
    doc.save(caminho)
    return str(caminho)


def test_extrai_questoes_de_4_e_5_alternativas(tmp_path):
    prova = _pdf(tmp_path / "p.pdf", [
        "1. Qual a capital do Brasil?", "(A) Rio", "(B) Brasília", "(C) São Paulo", "(D) Salvador",
        "2. Quanto é 2 + 2?", "(A) 3", "(B) 4", "(C) 5", "(D) 6",
    ])
    gab = _pdf(tmp_path / "g.pdf", ["001 - B", "002 - B"])
    g = multipla.ler_gabarito(gab)
    assert g == {1: "B", 2: "B"}
    qs = multipla.extrair_questoes(ler_documento(prova), set(g))
    assert [q["numero"] for q in qs] == [1, 2]
    assert qs[0]["alternativas"]["B"] == "Brasília" and set(qs[0]["alternativas"]) == set("ABCD")


def test_gabarito_em_grade_e_anulada(tmp_path):
    gab = _pdf(tmp_path / "g.pdf", ["1", "2", "3", "A", "X", "C"])
    assert multipla.ler_gabarito(gab) == {1: "A", 2: "X", 3: "C"}


def _q(**kw):
    base = dict(tipo="multipla_escolha", enunciado="Texto", materia="Português", gabarito="A", anulada=False,
                alternativas={l: f"alt {l}" for l in "ABCD"})
    return base | kw


def test_validacao_aceita_4_alternativas_e_barra_incompletas_ou_coladas():
    assert validar(_q())[0] == "ok"
    assert validar(_q(alternativas={}))[0] == "revisar"
    colada = _q(alternativas={"A": "x", "B": "y", "C": "z", "D": "R$ 5,00. 20. Um aplicativo de entrega"})
    assert validar(colada) == ("revisar", "alternativa colada na questão seguinte")


def test_converte_dataset_oab(tmp_path, monkeypatch):
    from importador import fonte_oab

    monkeypatch.setattr(fonte_oab, "SAIDA", tmp_path)
    linha = lambda n, tipo: dict(exam_id="2010-01", exam_year="2010", question_number=n, question_type=tipo, nullified=False,
                                 question=f"Pergunta {n}", answerKey="B", choices={"label": list("ABCD"), "text": ["a", "b", "c", "d"]})
    assert fonte_oab.converter([linha(1, "CIVIL"), linha(2, None)]) == ["oab-2010-01"]  # sem área informada: fica de fora
    q = json.loads((tmp_path / "oab-2010-01" / "prova.json").read_text(encoding="utf-8"))["questoes"]
    assert [(x["materia"], x["gabarito"], x["status"]) for x in q] == [("Direito Civil", "B", "ok")]


def test_alternativas_na_mesma_linha_e_pagina_de_instrucoes(tmp_path):
    prova = _pdf(tmp_path / "p.pdf", ["INSTRUÇÕES", "1. Marque a) no cartão", "a) um", "b) dois"])
    doc = pymupdf.open(prova)
    p = doc.new_page()
    p.insert_text((40, 60), "1 Qual é a resposta? (A) um (B) dois (C) três (D) quatro (E) cinco", fontsize=9)
    doc.save(tmp_path / "q.pdf")
    qs = multipla.extrair_questoes(ler_documento(str(tmp_path / "q.pdf")), {1})
    assert len(qs) == 1 and qs[0]["alternativas"]["C"] == "três" and set(qs[0]["alternativas"]) == set("ABCDE")
