import argparse
import sys

COMANDOS = {
    "extrair": "lê a prova e o gabarito (PDF) e gera o arquivo local com as questões (offline, sem IA)",
    "enviar": "envia o resultado de `extrair` para a conta do usuário no Supabase",
    "classificar": "sugere o assunto das questões sem assunto (opcional, usa modelos)",
}


def montar_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m importador", description="Importador de provas: extrai questões de PDFs de provas e gabaritos oficiais.")
    sub = parser.add_subparsers(dest="comando", required=True, metavar="comando")
    for nome, ajuda in COMANDOS.items():
        sp = sub.add_parser(nome, help=ajuda, description=ajuda)
        if nome == "classificar":
            sp.add_argument("--limiar", type=float, default=0.55, help="similaridade mínima para sugerir (padrão 0.55)")
            sp.add_argument("--sem-llm", action="store_true", help="não consulta o modelo de linguagem, mesmo com LLM_MODEL definido")
        if nome == "enviar":
            sp.add_argument("pasta", help="pasta gerada por `extrair` (ou só o nome dela, dentro de importador/saida)")
        if nome == "extrair":
            sp.add_argument("prova", help="PDF da prova")
            sp.add_argument("gabarito", help="gabarito definitivo (PDF ou CSV numero,resposta)")
            sp.add_argument("--banca", required=True, help="ex.: cebraspe")
            sp.add_argument("--orgao", required=True)
            sp.add_argument("--cargo", required=True)
            sp.add_argument("--ano", required=True, type=int)
            sp.add_argument("--tipo", help="rótulo livre; padrão deduzido do formato")
            sp.add_argument("--materia", action="append", default=[], metavar="FAIXA=NOME", help="ex.: 1-10=Português (repetível); sobrepõe o cabeçalho da prova")
            sp.add_argument("--secao-gabarito", help="regex do título do bloco no gabarito quando há vários cargos/tipos (ex.: 'Técnico Administrativo - TIPO 1')")
            sp.add_argument("--nome", help="nome da pasta de saída (padrão: nome do PDF)")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = montar_parser().parse_args(argv)
    if args.comando == "classificar":
        from .classificar import rodar
        return rodar(args)
    if args.comando == "enviar":
        from .enviar import rodar
        return rodar(args)
    if args.comando == "extrair":
        from .extrair import rodar
        return rodar(args)
    print(f"comando '{args.comando}' ainda não implementado", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
