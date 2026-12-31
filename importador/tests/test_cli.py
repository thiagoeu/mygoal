import pytest

from importador.__main__ import COMANDOS, montar_parser


def test_lista_os_tres_comandos(capsys):
    with pytest.raises(SystemExit) as saida:
        montar_parser().parse_args(["--help"])
    assert saida.value.code == 0
    texto = capsys.readouterr().out
    for comando in ("extrair", "enviar", "classificar"):
        assert comando in texto
    assert set(COMANDOS) == {"extrair", "enviar", "classificar"}


def test_sem_comando_e_erro():
    with pytest.raises(SystemExit) as saida:
        montar_parser().parse_args([])
    assert saida.value.code != 0
