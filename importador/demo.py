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

# Múltipla escolha (parser genérico `bancas/multipla.py`). Matérias por faixa, conferidas nos enunciados.
# Fontes e ressalvas de cada arquivo: LEIA-ME.md da pasta da banca.
_VUN = "Gabarito preliminar (Vunesp), cópia do espelho público"
_FCC = "Espelho público (eticaconcursos), gabarito do caderno Tipo 1"
_BB = ["1-10=Língua Portuguesa", "11-15=Língua Inglesa", "16-20=Matemática", "21-25=Atualidades do Mercado Financeiro", "26-30=Matemática Financeira",
       "31-40=Conhecimentos Bancários", "41-55=Informática", "56-70=Vendas e Negociação"]  # do próprio gabarito da Cesgranrio
_MULT = [
    dict(nome="cesgranrio-caixa-2021-tecnico-bancario", banca="cesgranrio", prova="cesgranrio/cesgranrio-caixa-tecnico-bancario-2021-prova.pdf", gabarito="cesgranrio/cesgranrio-caixa-tecnico-bancario-2021-gabarito.pdf",
         orgao="Caixa Econômica Federal", cargo="Técnico Bancário Novo", ano=2021, tipo="Gabarito oficial (Cesgranrio), caderno C",
         faixas=["1-10=Língua Portuguesa", "11-20=Matemática Financeira", "21-30=Conhecimentos Bancários", "31-35=Probabilidade e Estatística", "36-45=Informática", "46-60=Atendimento Bancário"]),
    dict(nome="cesgranrio-bb-2021-escriturario", banca="cesgranrio", prova="cesgranrio/cesgranrio-bb-escriturario-2021-prova.pdf", gabarito="cesgranrio/cesgranrio-bb-escriturario-2021-gabarito.pdf",
         orgao="Banco do Brasil", cargo="Escriturário - Agente Comercial", ano=2021, tipo="Gabarito oficial (Cesgranrio), Prova A, versão 1",
         faixas=_BB),
    dict(nome="cesgranrio-bb-2023-escriturario", banca="cesgranrio", prova="cesgranrio/cesgranrio-bb-escriturario-2023-prova.pdf", gabarito="cesgranrio/cesgranrio-bb-escriturario-2023-gabarito.pdf",
         orgao="Banco do Brasil", cargo="Escriturário - Agente Comercial", ano=2023, tipo="Gabarito oficial (Cesgranrio), Prova A, versão 1",
         faixas=_BB),
    dict(nome="cesgranrio-banrisul-2022-escriturario", banca="cesgranrio", prova="cesgranrio/cesgranrio-banrisul-escriturario-2022-prova.pdf", gabarito="cesgranrio/cesgranrio-banrisul-escriturario-2022-gabarito.pdf",
         orgao="Banrisul", cargo="Escriturário", ano=2023, tipo="Gabarito oficial (Cesgranrio), versão 1",
         faixas=["1-15=Língua Portuguesa", "16-20=Matemática", "21-25=Atualidades do Mercado Financeiro", "26-35=Matemática Financeira", "36-45=Conhecimentos Bancários", "46-55=Informática", "56-75=Vendas e Negociação", "76-80=Ética e Diversidade"]),
    dict(nome="fgv-tce-rr-2025-tecnico-adm", banca="fgv", prova="fgv/fgv-tcerr-tecnico-administrativo-2025-prova.pdf", gabarito="fgv/fgv-tcerr-tecnico-administrativo-2025-gabarito.pdf",
         secao_gabarito="Técnico Administrativo - TIPO 1", orgao="TCE-RR", cargo="Técnico Administrativo", ano=2025, tipo="Múltipla escolha A-E (FGV), caderno Tipo 1",
         faixas=["1-10=Língua Portuguesa", "11-20=Raciocínio Lógico e Matemática", "21-60=Conhecimentos Específicos", "61-70=Informática"]),
    dict(nome="fgv-tj-rs-2025-tecnico-adm", banca="fgv", prova="fgv/fgv-tjrs-tecnico-judiciario-adm-jud-2025-prova-tipo04.pdf", gabarito="fgv/fgv-tjrs-tecnico-judiciario-adm-jud-2025-gabarito.pdf",
         secao_gabarito="Técnico do Poder Judiciário - Área administrativo-judiciária - 4 - Turno Tarde", orgao="TJ-RS", cargo="Técnico Judiciário - Área Administrativo-Judiciária", ano=2025, tipo="Múltipla escolha A-E (FGV), caderno Tipo 4",
         faixas=["1-28=Língua Portuguesa", "29-52=Raciocínio Lógico", "53-68=Legislação", "69-80=Informática"]),
    dict(nome="fcc-trt4-2022-tecnico-adm", banca="fcc", prova="fcc/fcc-trt4-tecnico-judiciario-administrativa-2022-prova.pdf", gabarito="fcc/fcc-trt4-tecnico-judiciario-administrativa-2022-gabarito.pdf",
         orgao="TRT-4", cargo="Técnico Judiciário - Área Administrativa", ano=2022, tipo=_FCC,
         faixas=["1-15=Língua Portuguesa", "16-21=Raciocínio Lógico e Matemática", "22-45=Conhecimentos Específicos", "46-60=Direito do Trabalho e Processual do Trabalho"]),
    dict(nome="fcc-trt5-2022-tecnico-adm", banca="fcc", prova="fcc/fcc-trt5-tecnico-judiciario-administrativa-2022-prova.pdf", gabarito="fcc/fcc-trt5-tecnico-judiciario-administrativa-2022-gabarito.pdf",
         orgao="TRT-5", cargo="Técnico Judiciário - Área Administrativa", ano=2022, tipo=_FCC,
         faixas=["1-12=Língua Portuguesa", "13-15=Raciocínio Lógico e Matemática", "16-51=Conhecimentos Específicos", "52-60=Direito do Trabalho e Processual do Trabalho"]),
    dict(nome="fcc-trt9-2022-tecnico-adm", banca="fcc", prova="fcc/fcc-trt9-tecnico-judiciario-administrativa-2022-prova.pdf", gabarito="fcc/fcc-trt9-tecnico-judiciario-administrativa-2022-gabarito.pdf",
         orgao="TRT-9", cargo="Técnico Judiciário - Área Administrativa", ano=2022, tipo="Espelho público (eticaconcursos), caderno Tipo 5",
         faixas=["1-14=Língua Portuguesa", "15-21=Raciocínio Lógico e Matemática", "22-51=Direito do Trabalho e Processual do Trabalho", "52-60=Direito Administrativo"]),
    dict(nome="vunesp-lins-2024-agente-adm", banca="vunesp", prova="vunesp/vunesp-prefeitura-lins-agente-administrativo-2024-prova.pdf", gabarito="vunesp/vunesp-prefeitura-lins-agente-administrativo-2024-gabarito.pdf",
         orgao="Pref. Lins", cargo="Agente Administrativo", ano=2024, tipo=_VUN,
         faixas=["1-15=Língua Portuguesa", "16-25=Matemática", "26-30=Informática", "31-50=Conhecimentos Específicos"]),
    dict(nome="vunesp-paulinia-2025-agente-adm", banca="vunesp", prova="vunesp/vunesp-prefeitura-paulinia-agente-administrativo-2025-prova.pdf", gabarito="vunesp/vunesp-prefeitura-paulinia-agente-administrativo-2025-gabarito.pdf",
         orgao="Pref. Paulínia", cargo="Agente Administrativo", ano=2025, tipo=_VUN,
         faixas=["1-10=Língua Portuguesa", "11-15=Matemática", "16-20=Informática", "21-40=Conhecimentos Específicos"]),
    dict(nome="vunesp-peruibe-2023-agente-adm", banca="vunesp", prova="vunesp/vunesp-prefeitura-peruibe-agente-administrativo-2023-prova.pdf", gabarito="vunesp/vunesp-prefeitura-peruibe-agente-administrativo-2023-gabarito.pdf",
         secao_gabarito="010. PROVA OBJETIVA", orgao="Pref. Peruíbe", cargo="Agente Administrativo", ano=2023, tipo=_VUN,
         faixas=["1-8=Língua Portuguesa", "9-16=Matemática", "17-20=Informática", "21-40=Conhecimentos Específicos"]),
    dict(nome="vunesp-vista-alegre-2024-agente-adm", banca="vunesp", prova="vunesp/vunesp-prefeitura-vistaalegredoalto-agente-administrativo-2024-prova.pdf", gabarito="vunesp/vunesp-prefeitura-vistaalegredoalto-agente-administrativo-2024-gabarito.pdf",
         orgao="Pref. Vista Alegre do Alto", cargo="Agente Administrativo", ano=2024, tipo=_VUN,
         faixas=["1-10=Língua Portuguesa", "11-20=Matemática", "21-26=Informática", "27-50=Conhecimentos Específicos"]),
    dict(nome="ibfc-saeb-ba-2023-tecnico-adm", banca="ibfc", prova="ibfc/ibfc-saeb-ba-tecnico-administrativo-2023-prova.pdf", gabarito="ibfc/ibfc-saeb-ba-tecnico-administrativo-2023-gabarito.pdf",
         orgao="SAEB-BA", cargo="Técnico Administrativo", ano=2023, tipo="Múltipla escolha A-D (IBFC)",
         faixas=["1-10=Língua Portuguesa", "11-16=Raciocínio Lógico e Matemática", "17-24=Informática", "25-30=Legislação", "31-50=Conhecimentos Específicos"]),
    dict(nome="ibfc-cet-santos-2023-assistente-adm", banca="ibfc", prova="ibfc/ibfc-cet-santos-assistente-administrativo-2023-prova.pdf", gabarito="ibfc/ibfc-cet-santos-assistente-administrativo-2023-gabarito.pdf",
         orgao="CET Santos", cargo="Assistente Administrativo", ano=2023, tipo="Múltipla escolha A-D (IBFC)",
         faixas=["1-10=Língua Portuguesa", "11-16=Informática", "17-26=Legislação", "27-40=Conhecimentos Específicos"]),
    dict(nome="aocp-joao-pessoa-2021-assistente-adm", banca="aocp", prova="aocp/aocp-pref-joaopessoa-assistente-administrativo-2021-prova.pdf", gabarito="aocp/aocp-pref-joaopessoa-assistente-administrativo-2021-gabarito.pdf",
         secao_gabarito="ASSISTENTE ADMINISTRATIVO - PROVA 1", orgao="Pref. João Pessoa", cargo="Assistente Administrativo", ano=2021, tipo="Gabarito pós-recursos (AOCP), caderno Tipo 01, espelho público",
         faixas=["1-10=Língua Portuguesa", "11-15=Raciocínio Lógico e Matemática", "16-20=Informática", "21-60=Conhecimentos Específicos"]),
    dict(nome="aocp-ufabc-2025-assistente-adm", banca="aocp", prova="aocp/aocp-ufabc-assistente-administracao-2025-prova.pdf", gabarito="aocp/aocp-ufabc-assistente-administracao-2025-gabarito.pdf",
         secao_gabarito="ASSISTENTE EM ADMINISTRAÇÃO - PROVA 1", orgao="UFABC", cargo="Assistente em Administração", ano=2025, tipo="Gabarito preliminar (AOCP), caderno Tipo 01, espelho público",
         faixas=["1-10=Língua Portuguesa", "11-15=Raciocínio Lógico e Matemática", "16-40=Conhecimentos Específicos"]),
]
DEMO.extend(_MULT)


def main() -> None:
    for d in DEMO:
        try:
            r = extrair(
                str(PROVAS / d["prova"]), str(PROVAS / d["gabarito"]), d.get("banca", "cebraspe"), d["orgao"], d["cargo"], d["ano"],
                d.get("tipo"), d["faixas"], nome=d["nome"], secao_gabarito=d.get("secao_gabarito"),
            )
            imprimir_relatorio(r, __import__("sys").stdout)
        except ErroExtracao as e:
            print(f"{d['nome']}: {e}")


if __name__ == "__main__":
    main()
