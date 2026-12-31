# Proposal

## Why

Quem estuda para concurso público costuma controlar horas, questões e o conteúdo do edital em planilhas soltas ou de cabeça, e assim fica difícil enxergar a evolução e achar as matérias fracas. Treinar com questões reais também costuma exigir assinatura de sites de questões, embora as bancas publiquem de graça as provas anteriores e os gabaritos oficiais, em PDF. Um MVP web simples que junte as duas coisas, um banco de questões montado a partir desses PDFs e o acompanhamento do estudo, resolve isso a custo mínimo.

## What Changes

- Nova aplicação web responsiva (abre no celular e no computador) com login por e-mail e senha.
- Cadastro de **matérias** e de **tópicos do edital**, com marcação de tópico concluído, que serve de guia do que falta estudar. Os tópicos também são a lista de assuntos das questões.
- **Importador de provas** (ferramenta local em Python): lê o PDF de uma prova e o gabarito oficial e extrai as questões com regras por banca, sem IA e sem serviço pago. Valida o resultado e envia para a conta do usuário. O que não passar na validação vai para uma fila de revisão.
- **Classificação por assunto**, opcional: matéria pelo cabeçalho da prova, assunto por similaridade com os tópicos do edital e, se o usuário quiser, um modelo de linguagem de qualquer fornecedor compatível com a API da OpenAI. O usuário confirma ou corrige.
- **Banco de questões** com filtros (banca, órgão, ano, matéria, assunto), fila de revisão e edição.
- **Resolução de questões**: o usuário monta uma lista a partir de filtros, responde e vê a correção na hora, com o gabarito oficial. Cada resposta fica guardada.
- **Registro de sessões de estudo**: data, matéria, minutos estudados, questões feitas e questões certas fora da plataforma, com histórico editável.
- **Painel de estatísticas**: totais, desempenho por matéria, por assunto e por banca, evolução semanal de horas e de taxa de acerto, e uma sugestão de foco. Questões feitas e acertos somam as sessões e as respostas dadas na plataforma.
- **Metas semanais opcionais**: minutos, questões e taxa de acerto, com o progresso da semana atual no painel.
- Fora do escopo do MVP: download automático de provas dos sites das bancas, geração de questões novas por IA, simulado cronometrado com várias matérias, cronograma automático, peso das matérias no edital, vários concursos por usuário, compartilhamento do banco entre usuários, importação pela interface web, notificações e app nativo. Ficam para changes futuras.

**Premissas:** as questões vêm exclusivamente das provas e gabaritos oficiais que o usuário baixa, e a plataforma nunca inventa questões nem respostas. O gabarito definitivo da banca é a fonte da resposta correta.

## Capabilities

### New Capabilities
- `autenticacao`: cadastro, login e logout por e-mail e senha, e isolamento total dos dados de cada usuário.
- `materias`: cadastro de matérias e dos tópicos do edital de cada uma, com marcação de tópico concluído.
- `registro-estudo`: registro, listagem, edição e exclusão das sessões de estudo (tempo e questões feitas fora da plataforma).
- `importacao-provas`: extração das questões a partir dos PDFs da prova e do gabarito, com validação, matéria pelo cabeçalho e envio para a conta do usuário.
- `classificacao-assunto`: sugestão e confirmação do assunto de cada questão, com modelos opcionais e intercambiáveis.
- `banco-questoes`: consulta, filtros, revisão e edição das questões importadas.
- `resolucao-questoes`: montagem de listas, resposta com correção imediata e registro das respostas.
- `estatisticas`: cálculo e exibição dos indicadores de desempenho e evolução, incluindo a sugestão de foco.
- `metas`: definição das metas semanais opcionais e acompanhamento do progresso na semana atual.

### Modified Capabilities
<!-- Nenhuma: o projeto ainda não tem specs. -->

## Impact

- Projeto novo (greenfield): cria o front-end web, o esquema do banco, as políticas de acesso e o importador.
- Dependências do front-end: Vite, React, TypeScript, Tailwind CSS, Recharts, React Router, supabase-js e Vitest.
- Dependências do importador: Python 3.13, PyMuPDF, supabase-py, numpy e pytest. Opcionais: OCRmyPDF com Tesseract (PDF escaneado) e um servidor de modelos compatível com a API da OpenAI (Ollama ou LM Studio local, ou um serviço na nuvem).
- Serviços externos: Supabase (Postgres, autenticação e armazenamento de imagens, plano gratuito) e hospedagem estática gratuita (Vercel ou Netlify).
- Dados armazenados: e-mail do usuário, histórico de estudo, questões, respostas e imagens, protegidos por Row Level Security. Os PDFs das provas ficam fora do repositório.
