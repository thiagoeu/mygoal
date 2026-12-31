# Tasks

## 1. Base local: front-end e banco

- [x] 1.1 Criar o front-end na raiz do repositório com Vite, React, TypeScript, Tailwind CSS, React Router e Vitest, e verificar que `npm run build` conclui e `npm run dev` serve uma página.
- [x] 1.2 Instalar `recharts`, `@supabase/supabase-js` e, como dependência de desenvolvimento, `@electric-sql/pglite`, e verificar que `npm run build` continua passando.
- [x] 1.3 Escrever `supabase/migrations/0001_init.sql` (`materias`, `topicos`, `sessoes` e `metas` com constraints, `unique (id, user_id)`, FKs compostas, cascatas e RLS) e `supabase/tests/0001.test.ts` com PGlite e stubs de `auth`; verificar que `npm test` passa cobrindo: nome de matéria único sem diferenciar maiúsculas, sessão com mais certas que feitas, com minutos e questões zerados e com 1441 minutos recusadas, FK composta recusando matéria de outro usuário, exclusão de matéria em cascata e isolamento por RLS entre dois usuários.
- [x] 1.4 Escrever `supabase/migrations/0002_questoes.sql` (`provas`, `textos`, `questoes`, `respostas`, gatilhos, `montar_lista`, bucket `questoes-img` e policies, com stubs de `storage` nos testes) e `supabase/tests/0002.test.ts`; verificar que `npm test` passa cobrindo: questão "ok" sem gabarito ou sem matéria recusada, `correta` calculada pelo gatilho, resposta a questão anulada ou em "revisar" recusada, recálculo das respostas ao corrigir o gabarito, exclusão de tópico mantendo a questão "sem assunto", cascata matéria → questões → respostas, `hash` e `arquivo_hash` únicos por usuário, `montar_lista` respeitando filtros, anuladas, "só não resolvidas" e "só as que errei", e isolamento por RLS.

## 2. Importador: extração (Cebraspe)

- [x] 2.1 Criar o pacote `importador/` (Python 3.13, `requirements.txt` com `pymupdf`, `numpy`, `supabase` e `pytest`) com os comandos `extrair`, `enviar` e `classificar` ainda vazios, e verificar que `python -m importador --help` lista os três e `pytest` roda.
- [x] 2.2 Receber do usuário 2 ou 3 provas reais da Cebraspe com os gabaritos definitivos, guardá-las em `importador/provas/` (fora do git) e inspecionar o texto e os blocos extraídos de cada uma; verificar que as notas do layout (colunas, cabeçalhos, como a anulada aparece) ficam registradas em `importador/bancas/cebraspe.md`.
- [x] 2.3 Implementar a leitura do PDF: blocos ordenados por coluna e posição, remoção de cabeçalhos e rodapés repetidos e detecção de PDF sem camada de texto; verificar com testes sobre blocos sintéticos e com a prova real, cujo texto sai com as questões em ordem crescente e sem mistura de colunas.
- [x] 2.4 Implementar o parser da Cebraspe para questões: itens de certo ou errado, múltipla escolha A–E, texto associado compartilhado por várias questões e cabeçalhos de seção; verificar com fixtures de texto sintético no formato da banca e com a prova real.
- [x] 2.5 Implementar o parser do gabarito da Cebraspe (PDF e CSV `numero,resposta`) com questões anuladas, e o casamento com as questões pelo número; verificar com testes (gabarito casado, anulada, CSV) e com o gabarito real.
- [x] 2.6 Implementar `validacao.py` (lacunas na numeração, número de alternativas, enunciado vazio, gabarito ausente) com os motivos da spec; verificar com um teste por cenário da spec `importacao-provas`.
- [x] 2.7 Implementar a atribuição de matéria: cabeçalho normalizado, `apelidos.json`, faixa manual `--materia 1-10=Português` e "matéria não identificada" indo para "revisar"; verificar com testes de cada cenário da spec.
- [x] 2.8 Implementar o recorte de figuras e tabelas como PNG e a marcação de caracteres suspeitos para "revisar"; verificar que uma questão com figura da prova real gera a imagem e que o teste do texto com `�` resulta em "revisar".
- [x] 2.9 Implementar os hashes de prova (SHA-256 do PDF) e de questão (enunciado e alternativas normalizados); verificar com testes que o mesmo texto com acentos, caixa e espaços diferentes gera o mesmo hash e que textos diferentes geram hashes diferentes.
- [x] 2.10 Implementar o comando `extrair` de ponta a ponta (arquivo `prova.json`, imagens e relatório, com erro claro para banca sem suporte e para identificação incompleta); verificar rodando-o numa prova real sem internet, com o relatório batendo com o gabarito, e com testes dos dois erros.
- [x] 2.11 Implementar o tratamento de PDF escaneado: OCRmyPDF quando instalado, questões em "revisar" e erro explicando a instalação quando não estiver; verificar com um PDF só de imagem gerado nos testes, que deve produzir o erro do cenário sem OCR.
- [x] 2.12 Escrever `importador/README.md` com a instalação, as variáveis de ambiente, o uso de `extrair` e como adicionar uma banca; verificar seguindo-o do zero num `venv` novo até gerar o `prova.json` de uma prova real.
- [x] 2.13 Medir a extração das provas reais (questões "ok", em "revisar", anuladas e não encontradas) e anotar o resultado em `importador/bancas/cebraspe.md`; é o ponto de decisão do projeto: se mais de 20% das questões ficarem em "revisar" ou houver questões sumindo sem explicação, parar e rever a abordagem com o usuário antes de seguir.

## 3. Supabase real, autenticação e envio

- [x] 3.1 Com o usuário, criar o projeto no Supabase, aplicar `0001_init.sql` e `0002_questoes.sql`, configurar o Auth (senha mínima 8, confirmação de e-mail desligada) e guardar a URL e a chave `anon` em `.env.local` e `.env.example`; verificar que as tabelas, o bucket `questoes-img` e as policies aparecem no painel do Supabase.
- [x] 3.2 Implementar o cliente Supabase, as telas `/login` e `/cadastro`, a rota protegida e o logout; verificar manualmente os cenários da spec `autenticacao`: cadastro válido, senha curta, e-mail repetido, credenciais erradas com a mensagem única, sessão mantida ao recarregar, logout e redirecionamento sem login.
- [x] 3.3 Implementar o comando `enviar` (login do usuário, upload das imagens, gravação de prova, textos, matérias e questões com `ignore_duplicates`, e relatório); verificar enviando uma prova real e vendo as questões no Supabase, repetindo o envio sem criar nada novo e com uma senha errada que não grava nada.
- [x] 3.4 Escrever `scripts/rls-check.mjs` contra o Supabase real; verificar que ele passa, mostrando que o usuário A não lê nem grava dados do B (matérias, sessões, questões e respostas), não abre a imagem de uma questão do B e não registra resposta a questão do B.
- [x] 3.5 Escrever o `README.md` da raiz com a criação do projeto Supabase, as migrações, o Auth, as variáveis de ambiente e como rodar o app, os testes e o `rls-check`; verificar seguindo-o do zero num clone novo do repositório.

## 4. Matérias e tópicos

- [x] 4.1 Implementar a tela `/materias` com criar, renomear e excluir matérias (nome obrigatório e único sem diferenciar maiúsculas) e a confirmação de exclusão com as contagens de sessões, tópicos, questões e respostas; verificar manualmente os cenários da spec `materias` para matérias, inclusive cancelar a exclusão.
- [x] 4.2 Implementar os tópicos do edital (criar, renomear, excluir, marcar e desmarcar concluído) e o progresso por matéria ("4 de 10 (40%)" ou "sem tópicos"); verificar manualmente os cenários da spec `materias` para tópicos e que excluir um tópico com questões ligadas as mantém "sem assunto".

## 5. Banco de questões e resolução

- [x] 5.1 Implementar `/questoes` com listagem paginada, filtros (banca, órgão, ano, matéria, assunto e status), total do filtro, exibição do texto associado e das imagens por URL assinada e a orientação de banco vazio; verificar manualmente com as questões importadas os cenários de listagem da spec `banco-questoes`.
- [x] 5.2 Implementar a fila de revisão (`?status=revisar`) com o motivo, a edição de enunciado, alternativas, gabarito, matéria e assunto, o gabarito validado contra as alternativas e a recusa de marcar "ok" sem matéria ou sem gabarito; verificar manualmente os cenários da spec e que corrigir o gabarito de uma questão com respostas recalcula a correção delas.
- [x] 5.3 Implementar a exclusão de questão com confirmação e contagem de respostas, e a indicação "anulada"; verificar manualmente os cenários da spec e que uma questão anulada nunca entra numa lista.
- [x] 5.4 Implementar em `/resolver` a montagem da lista pela função `montar_lista` (filtros, quantidade de 1 a 100, aviso de menos questões que o pedido, "nenhuma questão encontrada" e as opções "só não resolvidas" e "só as que errei"); verificar manualmente os cenários de montagem da spec `resolucao-questoes`.
- [x] 5.5 Implementar a resposta com correção imediata e imutável, o resumo da lista (acertos, taxa e resultado por matéria, com opção de revisar as erradas), a sinalização de questão com problema e a manutenção das respostas ao sair no meio; verificar manualmente os cenários da spec e que sinalizar manda a questão para a fila de revisão.

## 6. Sessões, estatísticas e metas

- [x] 6.1 Implementar `/registrar` e `/historico` (registrar, validar, listar da mais recente para a mais antiga, filtrar por matéria, editar, excluir com confirmação, aviso sobre questões da plataforma e link para criar a primeira matéria); verificar manualmente os cenários da spec `registro-estudo`.
- [x] 6.2 Implementar em `src/lib/stats.ts` a conversão de sessões e respostas em eventos (descartando respostas a questões anuladas e usando o dia local) e as funções `resumo`, `semanaAtualVsAnterior`, `porMateria` e `evolucaoSemanal`, com testes Vitest; verificar que `npm test` cobre taxa ponderada, domingo e segunda, resposta às 23h30, sessões somadas a respostas, tempo só das sessões, semanas sem estudo e questão anulada.
- [x] 6.3 Implementar em `src/lib/stats.ts` as funções `porAssuntoEBanca`, `sugestaoFoco` e `progressoMetas`, com testes Vitest; verificar que `npm test` cobre os cenários de assunto, banca e "sem assunto", a ordem e os empates da sugestão de foco, a meta de acerto sem questões na semana e "meta batida".
- [x] 6.4 Implementar a busca paginada de sessões e de respostas (páginas de 1000 com `.range()`) com um teste Vitest que simula 2500 linhas e confirma que todas são lidas.
- [x] 6.5 Implementar o painel `/` (resumo, semana atual contra a anterior, desempenho por matéria, por assunto e por banca, gráficos de 12 semanas e sugestão de foco) e o painel vazio; verificar manualmente os cenários da spec `estatisticas` com dados reais de sessões e respostas.
- [x] 6.6 Implementar `/metas` (definir, alterar e remover cada meta com os limites da spec), o progresso no painel, a linha da meta de horas no gráfico e o convite quando não há metas; verificar manualmente os cenários da spec `metas`.

## 7. Classificação por assunto

- [x] 7.1 Implementar em `importador/` o cliente HTTP (`urllib`) para `/embeddings` e `/chat/completions` configurado por `LLM_BASE_URL`, `LLM_API_KEY`, `EMBED_MODEL` e `LLM_MODEL`, com cache SQLite de embeddings; verificar com testes contra um servidor HTTP falso que o cache evita a segunda chamada e que trocar a URL e o modelo basta para mudar de fornecedor.
- [x] 7.2 Implementar o comando `classificar` com a sugestão por similaridade (numpy), o limiar configurável, os exemplos confirmados, a restrição aos tópicos da matéria e o respeito aos assuntos confirmados; verificar com testes de vetores sintéticos para cada cenário da spec `classificacao-assunto`.
- [x] 7.3 Implementar a consulta opcional ao modelo de linguagem só para as questões abaixo do limiar, aceitando apenas um número válido da lista de tópicos; verificar com testes contra o servidor falso que uma resposta fora da lista é descartada.
- [x] 7.4 Implementar na tela `/questoes` a confirmação e a troca do assunto, com os estados "sem assunto", "sugerido" e "confirmado"; verificar manualmente os cenários de confirmação da spec e que uma nova rodada do `classificar` não altera o confirmado.
- [ ] 7.5 Calibrar o modelo de embeddings e o limiar com cerca de 50 questões reais já confirmadas e documentar os valores padrão e o uso do `classificar` no `importador/README.md`; verificar anotando a taxa de acerto medida. **Pendente:** exige ~50 questões já confirmadas e um modelo de embeddings, que ainda não existem; o limiar 0,55 é provisório (ver `importador/README.md`).

## 8. Deploy e verificação ponta a ponta

- [ ] 8.1 Adicionar o `vercel.json` com o rewrite para `index.html` e publicar o site na Vercel com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`; verificar que a URL pública abre, que o login funciona e que recarregar `/materias` não dá erro 404. **Pendente:** o `vercel.json` está pronto, mas a publicação exige a conta do usuário na Vercel e um projeto Supabase na nuvem.
- [x] 8.2 Percorrer o fluxo completo (importar uma prova, revisar as questões em "revisar", montar uma lista, responder, registrar uma sessão e definir metas) e rodar `npm test`, `pytest`, `node scripts/rls-check.mjs` e `openspec validate mvp-plataforma-estudos --strict`; verificar que tudo passa e que o painel mostra as estatísticas das sessões e das respostas.

## Workflow follow-up

- Arquivar a change com `/opsx:archive` depois da revisão e do deploy.
- Conferir os termos de cada banca antes de abrir a plataforma ao público.
