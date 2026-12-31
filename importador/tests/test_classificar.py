import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

import numpy as np
import pytest

from importador import llm
from importador.classificar import escolha_do_llm, sugerir


@pytest.fixture
def servidor():
    chamadas = []

    class H(BaseHTTPRequestHandler):
        def do_POST(self):
            corpo = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            chamadas.append((self.path, corpo["model"], self.headers.get("Authorization")))
            if self.path == "/v1/embeddings":
                dados = [{"index": i, "embedding": [float(len(t)), 1.0, 0.0]} for i, t in enumerate(corpo["input"])]
                saida = {"data": dados}
            else:
                saida = {"choices": [{"message": {"content": "2"}}]}
            b = json.dumps(saida).encode()
            self.send_response(200)
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def log_message(self, *a):
            pass

    s = HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}/v1", chamadas
    s.shutdown()


def test_cache_evita_segunda_chamada_e_trocar_de_fornecedor_basta_mudar_env(servidor, tmp_path, monkeypatch):
    url, chamadas = servidor
    monkeypatch.setenv("LLM_BASE_URL", url)
    monkeypatch.setenv("EMBED_MODEL", "modelo-a")
    monkeypatch.setenv("LLM_API_KEY", "segredo")
    cache = tmp_path / "c.sqlite"
    a = llm.embeddings(["um texto", "outro"], cache=cache)
    assert len(chamadas) == 1 and chamadas[0][2] == "Bearer segredo"
    assert np.allclose(np.linalg.norm(a, axis=1), 1)
    llm.embeddings(["um texto", "outro"], cache=cache)
    assert len(chamadas) == 1  # tudo veio do cache
    monkeypatch.setenv("EMBED_MODEL", "modelo-b")  # outro modelo = outro cache
    llm.embeddings(["um texto"], cache=cache)
    assert len(chamadas) == 2 and chamadas[1][1] == "modelo-b"
    monkeypatch.setenv("LLM_MODEL", "chat-x")
    assert llm.perguntar("qual?") == "2"


def test_sugestao_por_similaridade():
    vt = np.array([[1.0, 0, 0], [0, 1.0, 0]])
    assert sugerir(np.array([0.9, 0.1, 0]) / np.linalg.norm([0.9, 0.1, 0]), vt)[0] == 0
    assert sugerir(np.array([0.5, 0.5, 0.7]) / np.linalg.norm([0.5, 0.5, 0.7]), vt, limiar=0.9)[0] is None  # abaixo do limiar


def test_exemplos_confirmados_ajudam():
    vt = np.array([[1.0, 0, 0], [0, 1.0, 0]])
    q = np.array([0.1, 0.1, 0.99]); q /= np.linalg.norm(q)
    assert sugerir(q, vt, limiar=0.9)[0] is None
    ex = q.reshape(1, -1)  # uma questão parecida, já confirmada no tópico 1
    assert sugerir(q, vt, ex, [1], limiar=0.9)[0] == 1


def test_llm_so_aceita_numero_da_lista():
    assert escolha_do_llm("2", 3) == 1
    assert escolha_do_llm(" 3. ", 3) == 2
    for ruim in ("4", "0", "o assunto é o 2", "", None, "-1"):
        assert escolha_do_llm(ruim, 3) is None
