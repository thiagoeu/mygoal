# Design

## Context

O repositório ainda não tem código, só `openspec/` e `.claude/`. A motivação está em `proposal.md` (Why) e o comportamento esperado em `specs/`. As restrições que moldam a solução são: uma pessoa desenvolvendo, custo mínimo (extrair questões sem gastar tokens), um MVP que vá ao ar rápido e dados pessoais isolados por usuário. O ambiente de desenvolvimento é Windows, com Node 24 e Python 3.13, sem Ollama nem Tesseract instalados e com uma GPU de 4 GB, que só comporta modelos pequenos.

## Goals / Non-Goals

**Goals:**
- Não ter servidor próprio: o front-end fala direto com um backend gerenciado, e a segurança fica no banco.
- Ter um único artefato de deploy, um site estático.
- Concentrar toda a lógica de estatística num módulo puro e testado.
- Importador determinístico: a mesma entrada produz a mesma saída, sem rede e sem modelo. Modelos só entram na classificação, que é opcional e trocável por configuração.
- Nenhuma questão chega às listas de estudo sem passar pela validação automática ou pela revisão do usuário.

**Non-Goals:**
- SSR, SEO, funcionamento offline (PWA) e atualização em tempo real.
- Histórico de metas: só a meta atual é guardada (ver Riscos).
- Internacionalização: a interface é só em pt-BR.
- Baixar provas automaticamente dos sites das bancas.
- Gerar questões novas com IA.
- Importar pela interface web: o importador é uma ferramenta de linha de comando que roda no PC do usuário.
- Compartilhar o banco de questões entre usuários.

## Decisions

### Stack

| Camada | Escolha | Por quê | Alternativas consideradas |
|---|---|---|---|
| Front-end | **React + TypeScript** com **Vite** | O app inteiro fica atrás do login, então não precisa de SSR. Uma SPA vira um build estático e não exige servidor. | **Next.js**: vale quando há SEO, SSR ou rotas de API, e aqui não há; traria cookies de sessão e código de servidor sem ganho. **Streamlit**: é o mais rápido para um painel só seu, mas tem menos controle de UX, autenticação e multiusuário. |
| Backend, banco, login e arquivos | **Supabase** (Postgres, Auth, Storage e Row Level Security) | Entrega login, banco relacional, autorização por linha e armazenamento de imagens sem escrever API. As agregações do domínio cabem bem em SQL. | **Firebase**: é NoSQL, o que torna agregações e restrições mais trabalhosas. **PocketBase**: precisa de um servidor ligado 24/7. **API própria** (Express ou Django): é mais código e mais um serviço para hospedar. |
| Estilo | **Tailwind CSS** | Layout responsivo sem escrever CSS à parte. | Biblioteca de componentes (shadcn/ui, MUI): fica para quando houver muitos componentes repetidos. |
| Gráficos | **Recharts** | É declarativo em React e já tem `ReferenceLine` (linha da meta) e lacunas para semanas sem dado. | Chart.js: imperativo, precisa de um wrapper. |
| Rotas | **React Router** | URLs reais e botão "voltar" funcionando, para 9 telas. | — |
| Testes do front-end e do banco | **Vitest**, com **PGlite** para o banco | O Vitest já vem integrado ao Vite e cobre as estatísticas. O PGlite é um Postgres em memória (WASM), que permite testar migrações, gatilhos e RLS sem conta na nuvem. | Jest: exige configuração extra. Supabase local: exige Docker. |
| Importador | **Python 3.13** com **PyMuPDF** | O ecossistema de PDF e OCR é o de Python. O PyMuPDF devolve blocos de texto com coordenadas, o que resolve provas em duas colunas, e também renderiza recortes da página, que é o que as figuras precisam. | **pdfplumber**: bom em tabelas, mas mais lento e sem renderização de recortes. **pypdf**: não devolve posição do texto. **Extrair com LLM**: custa tokens, pode inventar texto e não dá para conferir; a regex é verificada pelo gabarito. |
| Envio do importador | **supabase-py** | Entra com o login do usuário e usa o mesmo RLS do front-end, sem chave de administrador. | API REST à mão: mais código sem ganho. |
| Testes do importador | **pytest** | Padrão do ecossistema e sem configuração. | — |
| OCR (opcional) | **OCRmyPDF** com Tesseract | Só para PDF escaneado, e só se aparecer. | — |
| Modelos (opcionais) | Qualquer endpoint **compatível com a API da OpenAI** (`/embeddings` e `/chat/completions`) | Ollama e LM Studio locais, OpenRouter, Groq e Gemini falam esse formato. Trocar de fornecedor é mudar variáveis de ambiente. | SDK de um fornecedor ou LangChain: prendem a um fornecedor sem ganho. **pgvector**: a dimensão do vetor fica presa a um modelo e a classificação roda em lote, fora do banco. |
| Deploy | **Vercel** (ou Netlify) | Site estático grátis, com deploy a cada push. | GitHub Pages: não faz rewrite de SPA sem truques. |

Ficam de fora de propósito: gerenciador de estado global, TanStack Query, biblioteca de formulários, Zod, biblioteca de datas e frameworks para o importador. Os campos nativos do HTML (`type="date"`, `min`, `max`, `step`, `required`) fazem a primeira validação, e as constraints do banco são a validação definitiva.

### Importador de provas

O importador fica em `importador/`, é um pacote Python executado por `python -m importador <comando>` e tem três comandos independentes:

```
extrair     prova.pdf + gabarito  →  saida/<prova>/prova.json + imagens/    (offline, sem IA)
enviar      saida/<prova>/        →  Supabase, entrando com o login do usuário
classificar (opcional)            →  sugere o tópico de cada questão "sem assunto"
```

**Extração.**
- `page.get_text("blocks")` devolve os blocos com coordenadas. Em páginas de duas colunas, os blocos são ordenados primeiro pela coluna (esquerda e depois direita) e depois pela posição vertical.
- Cabeçalhos e rodapés que se repetem na mesma posição em várias páginas são descartados.
- Um **módulo por banca** em `importador/bancas/<banca>.py` declara as regex dela: início de questão, alternativas, cabeçalhos de seção, texto associado, como a anulada aparece no gabarito. Um dicionário registra os módulos, e uma banca fora dele gera o erro da spec. A primeira banca é a **Cebraspe**, que traz questões de certo ou errado e de múltipla escolha, então valida os dois tipos; as outras entram depois, uma por módulo.
- Quando o bloco de uma questão contém imagem ou desenho vetorial (tabela, gráfico), o importador grava o recorte da região como PNG. Caracteres suspeitos no texto (como `�`) mandam a questão para "revisar".
- Se a página tem pouco texto, o PDF é tratado como escaneado: roda o OCRmyPDF se estiver instalado, e as questões saem como "revisar". Sem OCR, o erro explica a instalação.

**Gabarito.** Cada módulo de banca sabe ler o PDF do gabarito (pares número → resposta). Como alternativa, o importador aceita um CSV simples `numero,resposta`, para quando o PDF do gabarito sair ruim. Vale o gabarito definitivo, não o preliminar.

**Validação** (`validacao.py`, função pura): numeração sem lacunas, número de alternativas esperado, enunciado não vazio e gabarito presente. A saída é `ok` ou `revisar` com o motivo, e a spec `importacao-provas` lista os motivos.

**Matéria.** O cabeçalho de seção é normalizado (sem acento, minúsculas) e passado por um mapa de apelidos (`apelidos.json`). A faixa manual (`--materia 1-10=Português`) tem prioridade sobre o cabeçalho. O `enviar` procura a matéria do usuário pelo nome sem diferenciar maiúsculas e cria se não achar.

**Duplicatas.** O hash SHA-256 do PDF da prova identifica a prova (`provas.arquivo_hash`). O hash do enunciado e das alternativas normalizados (minúsculas, sem acento, espaços colapsados) identifica a questão (`questoes.hash`). Os dois são únicos por usuário, e o `enviar` usa `upsert` com `ignore_duplicates`, então reenviar é seguro.

**Gravação.** `enviar` entra com `IMPORTADOR_EMAIL` e `IMPORTADOR_SENHA`, sobe as imagens para o Storage em `{user_id}/{prova_id}/` e grava prova, textos e questões. O arquivo `.env` fica fora do git, e a chave `service_role` nunca é usada.

Configuração por variáveis de ambiente: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `IMPORTADOR_EMAIL`, `IMPORTADOR_SENHA` e, só para a classificação, `LLM_BASE_URL`, `LLM_API_KEY`, `EMBED_MODEL` e `LLM_MODEL`.

### Classificação em camadas

1. **Matéria**: vem do cabeçalho na extração, sem custo.
2. **Assunto por similaridade**: o `classificar` pede embeddings ao endpoint configurado (`EMBED_MODEL`), compara o enunciado com os tópicos da matéria por similaridade de cosseno (numpy) e, se passar do limiar, grava o tópico como `sugerido`. As questões já **confirmadas** de um tópico também entram como exemplos desse tópico, e é assim que as correções do usuário melhoram as sugestões.
3. **Modelo de linguagem** (só se `LLM_MODEL` estiver configurado): pergunta, com a lista numerada de tópicos, qual deles combina com a questão, com temperatura 0. Só um número válido da lista é aceito, e qualquer outra resposta é descartada.
4. **Usuário**: confirma ou troca na tela do banco de questões, e o estado passa a `confirmado`, que nenhuma reclassificação sobrescreve.

Os embeddings ficam num cache local em SQLite (stdlib), com chave `(modelo, sha256(texto))`, para reclassificar sem repetir chamadas. As chamadas HTTP usam `urllib` da biblioteca padrão. O limiar começa configurável e é calibrado com questões reais (ver Open Questions).

### Modelo de dados

Todas as tabelas têm `user_id uuid not null default auth.uid() references auth.users on delete cascade`, e todas têm `unique (id, user_id)`, que é o alvo das FKs compostas.

**Acompanhamento de estudo** (`supabase/migrations/0001_init.sql`):
- **`materias`**: `id`, `user_id`, `nome text not null check (length(trim(nome)) > 0)`, `created_at`. Índice único em `(user_id, lower(nome))`, que implementa o "nome repetido sem diferenciar maiúsculas".
- **`topicos`**: `id`, `user_id`, `materia_id`, `nome text not null`, `concluido boolean not null default false`, `created_at`.
- **`sessoes`**: `id`, `user_id`, `materia_id`, `data date not null`, `minutos int not null`, `questoes int not null default 0`, `acertos int not null default 0`, `observacao text`, `created_at`.
  - `check (minutos between 0 and 1440)`
  - `check (questoes >= 0 and acertos between 0 and questoes)`
  - `check (minutos > 0 or questoes > 0)`
  - `check (data <= current_date + 1)`: o servidor está em UTC, então a folga de 1 dia evita recusar a data de hoje em fusos adiantados. A regra exata ("não pode ser futura") fica na interface, com a data local.
- **`metas`**: `user_id` como chave primária (uma linha por usuário), mais `meta_minutos int`, `meta_questoes int` e `meta_acerto int`, todas opcionais. Valor nulo quer dizer "sem meta".
  - `check (meta_minutos between 30 and 10080 and meta_minutos % 30 = 0)`
  - `check (meta_questoes between 1 and 5000)`
  - `check (meta_acerto between 1 and 100)`
  - A meta de horas é guardada em minutos para ficar inteira; a interface mostra em horas.

**Banco de questões** (`supabase/migrations/0002_questoes.sql`):
- **`provas`**: `id`, `user_id`, `banca`, `orgao`, `cargo`, `ano int`, `tipo` (cor ou versão), `arquivo_hash text not null`, `created_at`. Único em `(user_id, arquivo_hash)`.
- **`textos`**: `id`, `user_id`, `prova_id`, `conteudo text`, `imagens text[]` (caminhos no Storage).
- **`questoes`**: `id`, `user_id`, `prova_id`, `numero int`, `materia_id` (nulo só em "revisar"), `topico_id` (nulo = "sem assunto"), `assunto_confirmado boolean not null default false`, `tipo` (`multipla_escolha` ou `certo_errado`), `enunciado text not null`, `alternativas jsonb` (`{"A": "...", ...}`, nulo em certo ou errado), `gabarito text`, `anulada boolean not null default false`, `status` (`ok` ou `revisar`), `motivo_revisao text`, `texto_id` (nulo se não houver), `imagens text[]`, `hash text not null`, `created_at`.
  - Único em `(user_id, hash)` e em `(prova_id, numero)`.
  - `check (gabarito is null or gabarito ~ '^[A-E]$' or gabarito in ('C','E'))`
  - `check (status <> 'ok' or (materia_id is not null and (anulada or gabarito is not null)))`: o banco garante que nenhuma questão "ok" fica sem matéria ou sem gabarito, mesmo com um erro no importador ou na interface.
  - O estado do assunto é derivado: `topico_id` nulo é "sem assunto"; preenchido com `assunto_confirmado` falso é "sugerido"; com `assunto_confirmado` verdadeiro é "confirmado". Se um tópico for excluído, a flag pode ficar verdadeira com `topico_id` nulo, e isso é inofensivo porque `topico_id` nulo manda. O `classificar` zera a flag ao sugerir de novo.
- **`respostas`**: `id`, `user_id`, `questao_id`, `resposta text not null`, `correta boolean not null`, `respondida_em timestamptz not null default now()`.

**Integridade entre usuários.** Todas as relações usam FK composta `(x_id, user_id) references x (id, user_id)`. Uma FK simples deixaria o usuário A ligar uma sessão, questão ou resposta a um registro do usuário B se soubesse o id dele. Comportamento ao excluir:
- `materias` apaga em cascata tópicos, sessões e questões (e, por elas, as respostas), como a spec `materias` descreve.
- `provas` apaga as questões e os textos dela.
- `questoes` apaga as respostas.
- `topicos` usa `on delete set null (topico_id)` em `questoes`, o que preserva as questões. A lista de colunas é necessária, senão o Postgres tentaria anular também o `user_id`. Exige Postgres 15 ou mais novo, que é o do Supabase.

**Gatilhos** (`security invoker`, então a RLS vale dentro deles):
- `respostas`, antes de inserir: carrega a questão, recusa se ela não está "ok" ou está anulada e define `correta = (resposta = gabarito)`. O cliente nunca informa `correta`, então não dá para forjar acerto nas estatísticas.
- `questoes`, depois de alterar `gabarito`: recalcula `correta` nas respostas dessa questão.

**RLS.** Habilitada em todas as tabelas, cada uma com uma policy `for all using (user_id = auth.uid()) with check (user_id = auth.uid())`. A chave `anon` do Supabase vai no front-end, e isso é seguro só porque a RLS existe. A chave `service_role` nunca vai para o front-end nem para o importador.

**Storage.** O bucket `questoes-img` é privado, com caminhos `{user_id}/{prova_id}/{arquivo}.png`. As policies em `storage.objects` exigem `(storage.foldername(name))[1] = auth.uid()::text`. O front-end exibe as imagens com URL assinada de curta duração (`createSignedUrl`).

**`montar_lista`.** Função SQL (`security invoker`) chamada por RPC, com os filtros, a quantidade e as opções "só não resolvidas" e "só as que errei". Ela existe porque ordem aleatória e anti-join com as respostas não se expressam na API REST do Supabase. Só devolve questões com `status = 'ok'` e `anulada = false`, ordenadas com `random()` e limitadas à quantidade. "Só as que errei" usa a resposta mais recente de cada questão.

### Estatísticas calculadas no navegador

O painel busca as sessões, as respostas (com a matéria, o tópico, a banca e a indicação de anulada da questão, por embed do PostgREST) e as matérias, e calcula tudo em `src/lib/stats.ts`, com funções puras e sem I/O. Sessões e respostas são convertidas para um mesmo tipo de evento `{ data, materiaId, topicoId?, banca?, minutos, questoes, acertos }`: uma sessão vira um evento com seus minutos e questões, e uma resposta vira um evento com `minutos: 0`, `questoes: 1` e `acertos` 0 ou 1. As respostas a questões anuladas são descartadas na conversão. As funções:
- `resumo`
- `semanaAtualVsAnterior`
- `porMateria`
- `porAssuntoEBanca`
- `evolucaoSemanal(12)`
- `sugestaoFoco`
- `progressoMetas`

Por quê: o volume de um usuário é pequeno (milhares de eventos por ano), funções puras são fáceis de testar com Vitest e não sobra view nem RPC no banco para manter. A alternativa, views SQL ou RPC, fica como caminho de evolução (ver Riscos).

**Paginação obrigatória:** o Supabase devolve no máximo 1000 linhas por requisição por padrão. A busca de sessões e a de respostas usam `.range()` em páginas de 1000 até vir uma página incompleta. Sem isso, as estatísticas sairiam truncadas sem nenhum aviso.

### Datas e semanas

- `sessoes.data` é do tipo `date`, sem hora, para não haver deslocamento de fuso.
- `respostas.respondida_em` é `timestamptz`. O navegador converte para o dia local antes de agrupar por semana, e é isso que faz uma resposta das 23h30 de domingo, que já é segunda em UTC, contar no domingo.
- O dia de hoje e os limites da semana (segunda a domingo) são calculados no navegador, com a hora local. A chave da semana é a data da segunda-feira no formato `YYYY-MM-DD`.
- Atenção: `new Date('2026-03-10')` interpreta a data como UTC e erra o dia no Brasil. Strings `YYYY-MM-DD` são convertidas em data local separando os números, sem usar biblioteca.

### Autenticação

- Login com e-mail e senha pelo Supabase Auth.
- No painel do Supabase: tamanho mínimo de senha 8, que garante a regra no servidor, e **confirmação de e-mail desligada** no MVP, para que o cadastro já entre no painel, como diz a spec. O e-mail padrão do Supabase também tem limite baixo de envios.
- A mensagem de erro de login é sempre a mesma, para não revelar se o e-mail existe.
- Um componente de rota protegida verifica a sessão (`supabase.auth.getSession` e `onAuthStateChange`) e manda para `/login` quem não estiver logado.

### Telas e rotas

| Rota | Tela | Capabilities |
|---|---|---|
| `/login` | Login | `autenticacao` |
| `/cadastro` | Cadastro | `autenticacao` |
| `/` | Painel | `estatisticas`, `metas` |
| `/registrar` | Registrar sessão | `registro-estudo` |
| `/historico` | Histórico de sessões | `registro-estudo` |
| `/materias` | Matérias e tópicos | `materias` |
| `/metas` | Metas | `metas` |
| `/questoes` | Banco de questões, filtros e fila de revisão (`?status=revisar`) | `banco-questoes`, `classificacao-assunto` |
| `/resolver` | Montar lista, responder e ver o resumo | `resolucao-questoes` |

Cada página chama o supabase-js diretamente e busca os dados de novo depois de cada alteração. Não há cache nem estado global. A lista em andamento em `/resolver` vive só no estado da página, porque a spec não exige retomá-la e as respostas confirmadas já ficam no banco.

### Ordem de entrega

A extração é o maior risco do projeto, então ela vem antes do resto da interface:
1. **Base local**: scaffold do front-end e migrações `0001` e `0002`, verificadas num Postgres em memória, sem depender de conta na nuvem.
2. **Extração do importador**, com a primeira banca (Cebraspe) testada em 2 ou 3 provas reais. É o ponto de decisão: se a extração falhar demais, a abordagem é revista antes de investir no resto.
3. **Supabase real, autenticação e `enviar`**: criar o projeto, entrar no app, gravar as questões e verificar o Auth, a RLS e o Storage no ambiente de verdade.
4. **Matérias e tópicos**, que a classificação e o banco usam.
5. **Banco de questões e resolução**.
6. **Sessões, estatísticas e metas**.
7. **Classificação** (`classificar`), que é opcional.
8. **Deploy e verificação ponta a ponta**.

### Testes

- **Vitest** em `src/lib/stats.test.ts`, que cobre os cenários das specs `estatisticas` e `metas`: taxa ponderada, virada de domingo para segunda, resposta perto da meia-noite, semanas vazias, sessões e respostas somadas, questão anulada, ordem e empates da sugestão de foco, e "meta batida".
- **pytest** em `importador/tests/`, com fixtures de **texto sintético** no formato de cada banca (não PDFs reais): extração de questões, certo ou errado, texto associado, casamento com o gabarito, anuladas, validação e seus motivos, matéria por cabeçalho, apelidos e faixa manual, hash de duplicatas e saída do modo escaneado.
- **Testes do banco** em `supabase/tests/`, com Vitest e PGlite (Postgres em memória, com stubs mínimos de `auth` e `storage`). Aplicam as migrações e verificam constraints, FKs compostas, cascatas, gatilhos, `montar_lista` e o isolamento por RLS entre dois usuários, sem precisar de conta na nuvem.
- **Script de verificação no ambiente real**, `scripts/rls-check.mjs`. Entra no Supabase com dois usuários de teste e confirma o que o Postgres em memória não cobre: o Auth, as policies do Storage (A não abre a imagem de B) e que A não lê nem grava dados de B pela API de verdade.
- O restante é verificado à mão seguindo os cenários das specs.

## Risks / Trade-offs

- [O layout das provas muda de um ano para outro dentro da mesma banca] → A validação pega os casos que falham e a fila de revisão cobre o resto. Cada módulo de banca tem fixtures e é ajustado quando aparece um formato novo.
- [Texto extraído com erro em fórmulas, símbolos e trechos sublinhados, e OCR que erra] → Caracteres suspeitos mandam a questão para "revisar", figuras e tabelas viram imagem e todo texto de OCR é "revisar". Questões que dependem de formatação do texto podem exigir correção manual.
- [O modelo que cabe em 4 GB de GPU é pequeno, e a sugestão de assunto erra] → O desenho tolera isso: é só sugestão, o usuário confirma, e as confirmações melhoram as próximas.
- [Direitos autorais e termos das bancas] → As provas e gabaritos são públicos, mas redistribuir pode ter regras. Uso pessoal é seguro, os PDFs ficam fora do git e o banco não é compartilhado entre usuários. Antes de abrir a plataforma ao público, conferir os termos de cada banca. O PyMuPDF é AGPL: tudo bem para uso pessoal, mas deve ser reavaliado (pdfplumber ou pypdfium2) se o importador virar serviço.
- [O gabarito em PDF de uma banca vem num formato difícil] → O CSV `numero,resposta` é a saída de emergência.
- [O Supabase gratuito pausa o projeto depois de 7 dias sem uso e limita o espaço (cerca de 500 MB de banco e 1 GB de arquivos)] → Uso frequente evita a pausa, e reativar no painel não perde dados. Texto de questões ocupa pouco, e as imagens só são guardadas quando a questão tem figura. Para não depender disso, o plano Pro.
- [As estatísticas no navegador não escalam para volumes grandes] → Isso só pesa acima de cerca de 10 mil eventos por usuário. Nesse caso, mover os cálculos para views ou RPC no Postgres. O comentário `ponytail:` no código marca esse limite.
- [Só a meta atual é guardada, então mudar a meta move a linha de meta em todo o gráfico] → Aceito no MVP. Uma tabela de histórico de metas fica para depois.
- [Sem confirmação de e-mail, qualquer pessoa cria contas com e-mails falsos] → Aceitável enquanto o uso é pessoal. Antes de abrir ao público, configurar SMTP próprio e ligar a confirmação.
- [O check de data futura no banco tem 1 dia de folga] → A regra exata fica na interface. No pior caso, alguém que chame a API diretamente registra uma sessão com data de amanhã, o que só afeta os próprios dados dele.
- [O site estático exige rewrite para links diretos] → Um `vercel.json` (ou `_redirects` na Netlify) manda todas as rotas para `index.html`.

## Migration Plan

Não há dados nem sistema anterior. Os passos para ir ao ar:
1. Criar o projeto no Supabase e rodar `0001_init.sql` e `0002_questoes.sql`, que também cria o bucket privado `questoes-img` e as policies dele. Configurar o Auth (senha mínima 8, confirmação de e-mail desligada, Site URL apontando para o domínio do deploy).
2. Conectar o repositório na Vercel com as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Fazer push na branch principal, o que dispara o deploy.
4. No PC do usuário: instalar as dependências do importador, definir as variáveis de ambiente (nunca no git) e rodar `extrair` e `enviar` na primeira prova.

Rollback: na Vercel, promover o deploy anterior. O banco só recebe migrações aditivas, e o importador não altera nada fora da conta do usuário.

## Open Questions

- Qual modelo de embeddings usar e qual o limiar de confiança. São calibrados com cerca de 50 questões reais já confirmadas, na tarefa da classificação, e não alteram as specs.
- Nome do app e domínio próprio: podem ser decididos depois do MVP.
