"""Extrai as provas de exemplo de `importador/provas/` (ver LEIA-ME.md). Uso: python -m importador.demo"""

from pathlib import Path

from .extrair import ErroExtracao, extrair, imprimir_relatorio

PROVAS = Path(__file__).parent / "provas"

DEMO = [
    dict(
        nome="pf-2021-agente", prova="CARGO_2_AGENTE_DE_POLCIA_FEDERAL.PDF", gabarito="GAB_DEFINITIVO_APF.pdf",
        orgao="Polícia Federal", cargo="Agente de Polícia Federal", ano=2021,
        faixas=[
            "1-24=Língua Portuguesa", "25-27=Direito Administrativo", "28-36=Direito Penal e Processual Penal",
            "37-48=Estatística", "49-60=Raciocínio Lógico", "61-96=Informática", "97-120=Contabilidade",
        ],
    ),
    dict(
        nome="tce-rj-2021-tecnico", prova="680_TCERJTECNICO_001_01.PDF", gabarito="GAB_DEFINITIVO_680_TCERJTECNICO_001_01.PDF",
        orgao="TCE-RJ", cargo="Técnico de Controle Externo (específicos)", ano=2021, faixas=[],
    ),
    dict(
        nome="pc-rj-2021-delegado", prova="662_PCRJ_001_01.PDF", gabarito="EDITAL_PCRJ_GABARITO_DEFINITIVO.PDF",
        orgao="PC-RJ", cargo="Delegado de Polícia", ano=2021,
        tipo="Gabarito parcial (tabela cortada no PDF oficial) - conferir",
        faixas=["1-100=Conhecimentos de Delegado (geral)"],
    ),
]


def main() -> None:
    for d in DEMO:
        try:
            r = extrair(
                str(PROVAS / d["prova"]), str(PROVAS / d["gabarito"]), "cebraspe", d["orgao"], d["cargo"], d["ano"],
                d.get("tipo"), d["faixas"], nome=d["nome"],
            )
            imprimir_relatorio(r, __import__("sys").stdout)
        except ErroExtracao as e:
            print(f"{d['nome']}: {e}")


if __name__ == "__main__":
    main()
