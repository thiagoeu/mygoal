import json
from pathlib import Path

import pymupdf
import pytest

from importador.extrair import ErroExtracao, extrair
from importador.materias import materia_da_faixa, nome_da_secao, parse_faixas, carregar_apelidos
from importador.texto import hash_texto, tem_suspeito
from importador.validacao import numeros_ausentes, validar

PROVAS = Path(__file__).parent.parent / "provas"


def _pdf(caminho: Path, linhas_por_pagina: list[list[tuple[float, str]]]) -> str:
    doc = pymupdf.open()
    for linhas in linhas_por_pagina:
        p = doc.new_page()
        for y, t in linhas:
            p.insert_text((40, y), t, fontsize=10)
    doc.save(caminho)
    return str(caminho)


@pytest.fixture
def prova_sintetica(tmp_path):
    pagina = [(60 + 22 * i, t) for i, t in enumerate([
        "-- PROVA OBJETIVA --", "-- LÍNGUA PORTUGUESA --",
        "Julgue os itens a seguir.",
        "1 O sol nasce no leste.", "2 A Lua é maior que o Sol.", "3 A água ferve a 100 graus ao nível do mar.",
    ])]
    prova = _pdf(tmp_path / "prova.pdf", [pagina] * 3)  # 3 páginas iguais: cabeçalho repetido não pode engolir o conteúdo
    gab = tmp_path / "gab.csv"
    gab.write_text("1,C\n2,E\n3,X\n", encoding="utf-8")
    return prova, str(gab)


def test_extrai_prova_sintetica(prova_sintetica, tmp_path):
    prova, gab = prova_sintetica
    r = extrair(prova, gab, "cebraspe", "Órgão X", "Cargo Y", 2024, saida=tmp_path / "saida", nome="t")
    q = {x["numero"]: x for x in r["questoes"]}
    assert {1, 2, 3} <= set(q)
    assert q[1]["gabarito"] == "C" and q[2]["gabarito"] == "E"
    assert q[3]["anulada"] and q[3]["gabarito"] is None and q[3]["status"] == "ok"
    assert q[1]["materia"] == "Português" and q[1]["status"] == "ok"
    assert len({x["hash"] for x in r["questoes"]}) == len(r["questoes"])
    assert json.loads((tmp_path / "saida" / "t" / "prova.json").read_text(encoding="utf-8"))["prova"]["arquivo_hash"]


def test_mesma_entrada_mesma_saida(prova_sintetica, tmp_path):
    prova, gab = prova_sintetica
    a = extrair(prova, gab, "cebraspe", "X", "Y", 2024, saida=tmp_path / "a", nome="t")
    b = extrair(prova, gab, "cebraspe", "X", "Y", 2024, saida=tmp_path / "b", nome="t")
    assert a == b


def test_faixa_manual_sobrepoe_cabecalho(prova_sintetica, tmp_path):
    prova, gab = prova_sintetica
    r = extrair(prova, gab, "cebraspe", "X", "Y", 2024, faixas=["1-3=Direito"], saida=tmp_path, nome="t")
    assert {q["materia"] for q in r["questoes"]} == {"Direito"}


def test_banca_nao_suportada(prova_sintetica, tmp_path):
    with pytest.raises(ErroExtracao, match="não suportada"):
        extrair(*prova_sintetica, "bancainexistente", "X", "Y", 2024, saida=tmp_path)


def test_arquivo_inexistente(tmp_path):
    with pytest.raises(ErroExtracao, match="não encontrado"):
        extrair("nao-existe.pdf", "x.csv", "cebraspe", "X", "Y", 2024, saida=tmp_path)


def test_pdf_sem_texto_nao_gera_saida(tmp_path):
    doc = pymupdf.open()
    doc.new_page()
    doc.save(tmp_path / "vazio.pdf")
    (tmp_path / "g.csv").write_text("1,C\n", encoding="utf-8")
    with pytest.raises(ErroExtracao, match="OCR"):
        extrair(str(tmp_path / "vazio.pdf"), str(tmp_path / "g.csv"), "cebraspe", "X", "Y", 2024, saida=tmp_path / "s")
    assert not (tmp_path / "s").exists()


def test_validacao():
    base = {"tipo": "certo_errado", "enunciado": "x", "gabarito": "C", "materia": "M"}
    assert validar(base) == ("ok", None)
    assert validar({**base, "enunciado": " "})[1] == "enunciado vazio"
    assert validar({**base, "gabarito": None})[1] == "sem gabarito"
    assert validar({**base, "gabarito": None, "anulada": True}) == ("ok", None)
    assert validar({**base, "gabarito": "B"})[1] == "gabarito inválido"
    assert validar({**base, "materia": None})[1] == "matéria não identificada"
    assert validar({**base, "enunciado": "a \ufffd b"})[1] == "caracteres suspeitos"
    mc = {"tipo": "multipla_escolha", "enunciado": "x", "gabarito": "B", "materia": "M", "alternativas": {l: "t" for l in "ABCDE"}}
    assert validar(mc) == ("ok", None)
    assert validar({**mc, "alternativas": {"A": "t", "B": "t"}})[1] == "alternativas incompletas"


def test_numeros_ausentes():
    assert numeros_ausentes([1, 2, 4], {1, 2, 3, 4, 5}) == [3, 5]
    assert numeros_ausentes([61, 62], None) == []


def test_materias_e_texto():
    assert parse_faixas(["1-10=Português", "11=Informática"]) == [(1, 10, "Português"), (11, 11, "Informática")]
    with pytest.raises(ValueError):
        parse_faixas(["10-1=X"])
    assert materia_da_faixa(11, parse_faixas(["1-10=A", "11=B"])) == "B"
    assert nome_da_secao("LÍNGUA PORTUGUESA", carregar_apelidos()) == "Português"
    assert nome_da_secao("CONHECIMENTOS ESPECÍFICOS", {}) == "Conhecimentos Específicos"
    assert hash_texto("Olá  Mundo") == hash_texto("ola mundo")
    assert tem_suspeito("\ue000") and not tem_suspeito("Ação — “ok” ≥ 3")


@pytest.mark.skipif(not (PROVAS / "CARGO_2_AGENTE_DE_POLCIA_FEDERAL.PDF").exists(), reason="PDF de exemplo não baixado")
def test_prova_real_pf(tmp_path):
    r = extrair(
        str(PROVAS / "CARGO_2_AGENTE_DE_POLCIA_FEDERAL.PDF"), str(PROVAS / "GAB_DEFINITIVO_APF.pdf"),
        "cebraspe", "PF", "Agente", 2021, saida=tmp_path, nome="pf",
    )
    assert r["relatorio"]["total"] == 120 and r["relatorio"]["ausentes"] == []
    assert sorted(q["numero"] for q in r["questoes"] if q["anulada"]) == [28, 92, 106, 108, 119]
