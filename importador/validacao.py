"""Validação automática das questões extraídas. Função pura: só olha os dados da questão."""

from .texto import tem_suspeito

LETRAS = ("A", "B", "C", "D", "E")


def validar(q: dict) -> tuple[str, str | None]:
    """Devolve ("ok", None) ou ("revisar", motivo). Anulada sem gabarito é válida."""
    if not (q.get("enunciado") or "").strip():
        return "revisar", "enunciado vazio"
    if q["tipo"] == "multipla_escolha":
        alt = q.get("alternativas") or {}
        if tuple(alt) != LETRAS or any(not (alt[l] or "").strip() for l in LETRAS):
            return "revisar", "alternativas incompletas"
    if not q.get("anulada"):
        if not q.get("gabarito"):
            return "revisar", "sem gabarito"
        if q["tipo"] == "multipla_escolha" and q["gabarito"] not in (q.get("alternativas") or {}):
            return "revisar", "gabarito inválido"
        if q["tipo"] == "certo_errado" and q["gabarito"] not in ("C", "E"):
            return "revisar", "gabarito inválido"
    textos = [q["enunciado"], q.get("contexto") or "", *(q.get("alternativas") or {}).values()]
    if any(tem_suspeito(t) for t in textos):
        return "revisar", "caracteres suspeitos"
    if not q.get("materia"):
        return "revisar", "matéria não identificada"
    if q.get("ocr"):
        return "revisar", "texto obtido por OCR"
    return "ok", None


def numeros_ausentes(encontrados: list[int], esperados: set[int] | None) -> list[int]:
    """Números esperados que não foram encontrados: os do gabarito e as lacunas na numeração."""
    achados = set(encontrados)
    alvo = set(esperados or ())
    if achados:
        alvo |= set(range(min(achados), max(achados) + 1))
    return sorted(alvo - achados)
