# Provas de amostra

Os PDFs desta pasta **não são versionados** (o `.gitignore` ignora `*.pdf`). Eles são públicos, baixados
dos sites das bancas, e servem só para desenvolver e testar o importador no computador local. Para baixá-los
de novo, use as URLs abaixo. Veja em `../bancas/cebraspe.md` o que cada arquivo é e as notas de layout.

| Arquivo | Origem |
|---|---|
| `CARGO_2_AGENTE_DE_POLCIA_FEDERAL.PDF` | https://cdn.cebraspe.org.br/concursos/pf_21/arquivos/CARGO_2_AGENTE_DE_POLCIA_FEDERAL.PDF |
| `GAB_DEFINITIVO_APF.pdf` | https://www.gov.br/pf/pt-br/acesso-a-informacao/servidores/concursos/provas-e-gabaritos-de-concursos-anteriores/concurso-carreira-policial-2021/agente-de-policia-federal/gab_definitivo_apf.pdf |
| `680_TCERJTECNICO_001_01.PDF` | https://cdn.cebraspe.org.br/concursos/TCE_RJ_21_TECNICO/arquivos/680_TCERJTECNICO_001_01.PDF |
| `GAB_DEFINITIVO_680_TCERJTECNICO_001_01.PDF` | https://cdn.cebraspe.org.br/concursos/tce_rj_21_tecnico/arquivos/GAB_DEFINITIVO_680_TCERJTECNICO_001_01.PDF |
| `680_TCERJTECNICO_CB1_01.PDF` | https://cdn.cebraspe.org.br/concursos/TCE_RJ_21_TECNICO/arquivos/680_TCERJTECNICO_CB1_01.PDF |
| `662_PCRJ_001_01.PDF` | https://cdn.cebraspe.org.br/concursos/PC_RJ_21_DELEGADO/arquivos/662_PCRJ_001_01.PDF |
| `EDITAL_PCRJ_GABARITO_DEFINITIVO.PDF` | https://cdn.cebraspe.org.br/concursos/pc_rj_21_delegado/arquivos/EDITAL_PCRJ_GABARITO_DEFINITIVO.PDF |
| `CARGO_2.PDF` | https://cdn.cebraspe.org.br/concursos/TCE_RJ_20/arquivos/CARGO_2.PDF |
| `541_DEPEN_CB1_03_SUPER.pdf` | https://cdn.cebraspe.org.br/Gabaritos/DEPEN_20/Provas/541_DEPEN_CB1_03_SUPER.pdf |

Antes de abrir a plataforma ao público, confira os termos de uso de cada banca sobre a redistribuição
das provas.

## Provas de múltipla escolha e do INSS

Cada subpasta tem o seu `LEIA-ME.md` com as URLs de origem e as ressalvas (os PDFs também não são versionados):
`fgv/`, `fcc/`, `vunesp/`, `ibfc/`, `aocp/`, `cesgranrio/`, `quadrix/`, `cebraspe-inss22/`, `cebraspe-outros/`.

Ressalvas que importam ao estudar com elas:
- **Vunesp**: gabaritos *preliminares*, de cópia pública (arquivos.qconcursos.com); o site oficial bloqueia download automatizado.
- **FCC**: cópia pública (eticaconcursos.com.br); não se sabe se o gabarito é o preliminar ou o definitivo.
- **AOCP**: cópia pública; UFABC 2025 é gabarito preliminar.
- **IBFC**: gabaritos pós-recurso, dos portais da banca.
- **Cesgranrio**: gabaritos oficiais, mas só a versão 1 do caderno (BB e Banrisul têm 5 versões, com a ordem das alternativas trocada).
- **Quadrix**: baixadas, mas o importador ainda não as lê com segurança (não foram importadas).
- **PC-RJ 2021**: o PDF oficial do gabarito tem a tabela cortada; 30 questões ficam "sem gabarito".

Para importar tudo: `python -m importador.demo` e, para cada pasta em `importador/saida/`, `python -m importador enviar <pasta>`.
