"""Módulos por banca. Para suportar uma banca nova, crie `<banca>.py` e registre aqui."""

from . import cebraspe, multipla

BANCAS = {
    "cebraspe": cebraspe,
    "cespe": cebraspe,  # nome antigo da Cebraspe
    **{b: multipla for b in ("fgv", "fcc", "vunesp", "cesgranrio", "ibfc", "aocp", "quadrix")},
}
