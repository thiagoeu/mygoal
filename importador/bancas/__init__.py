"""Módulos por banca. Para suportar uma banca nova, crie `<banca>.py` e registre aqui."""

from . import cebraspe

BANCAS = {
    "cebraspe": cebraspe,
    "cespe": cebraspe,  # nome antigo da Cebraspe
}
