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

_INSS_B = ["1-14=Língua Portuguesa", "15-20=Ética no Serviço Público", "21-26=Direito Constitucional", "27-40=Direito Administrativo", "41-45=Informática", "46-50=Raciocínio Lógico"]
for _n, _dia in (("760", "27/11/2022"), ("787", "11/12/2022")):
    DEMO.append(dict(
        nome=f"inss-2022-{_n}-basicos", prova=f"cebraspe-inss22/{_n}_INSS_CB1_01.PDF", gabarito=f"cebraspe-inss22/GAB_DEFINITIVO_{_n}_INSS_CB1_01.PDF",
        orgao="INSS", cargo="Técnico do Seguro Social (conhecimentos básicos)", ano=2022, tipo=f"Certo/Errado, aplicação {_dia}", faixas=_INSS_B,
    ))
    DEMO.append(dict(
        nome=f"inss-2022-{_n}-especificos", prova=f"cebraspe-inss22/{_n}_INSS_001_01.PDF", gabarito=f"cebraspe-inss22/GAB_DEFINITIVO_{_n}_INSS_001_01.PDF",
        orgao="INSS", cargo="Técnico do Seguro Social (conhecimentos específicos)", ano=2022, tipo=f"Certo/Errado, aplicação {_dia}", faixas=["51-120=Direito Previdenciário e Seguridade Social"],
    ))

DEMO.append(dict(
    nome="mec-2023-basicos", prova="cebraspe-outros/900_MEC_CB1_01.PDF", gabarito="cebraspe-outros/GAB_DEFINITIVO_900_MEC_CB1_01.PDF",
    orgao="MEC", cargo="Cargos de nível superior (conhecimentos básicos)", ano=2023, tipo="Certo/Errado",
    faixas=["1-15=Língua Portuguesa", "16-36=Direito Constitucional e Administrativo", "37-45=Administração Pública", "46-50=Atualidades"],
))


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
