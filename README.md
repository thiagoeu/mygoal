# mygoal

Plataforma para estudar para concursos públicos: banco de questões importado de provas oficiais, resolução com
correção imediata, estatísticas de evolução, metas semanais opcionais e controle de matérias e tópicos do edital.

Stack: React + TypeScript + Vite + Tailwind (front-end), Supabase (Postgres, Auth, Storage, com RLS), Python
(importador de provas, local e sem IA). O planejamento está em `openspec/changes/mvp-plataforma-estudos/`.

## Rodar tudo localmente

Pré-requisitos: Node 22+, Docker, Python 3.13.

```bash
npm install
npx supabase start -x postgres-meta,supavisor,imgproxy,edge-runtime,logflare,vector   # sobe o Supabase local e aplica supabase/migrations
npx supabase status          # mostra a URL e a chave "anon (publishable)"
cp .env.example .env.local   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY com o resultado do status
npm run dev                  # http://localhost:5173
```

Crie sua conta em `/cadastro` (senha com 8+ caracteres; no Supabase local não há confirmação por e-mail).

### Importar provas

```bash
python -m venv .venv && .venv/Scripts/activate        # Linux/macOS: source .venv/bin/activate
pip install -r importador/requirements.txt
cp importador/.env.example importador/.env           # URL, chave anon e a conta (e-mail e senha) que receberá as questões
python -m importador.demo                             # extrai as provas de exemplo de importador/provas/ (ver LEIA-ME.md)
python -m importador enviar pf-2021-agente            # envia para a sua conta (idem tce-rj-2021-tecnico, pc-rj-2021-delegado)
```

Detalhes, outras bancas e classificação por assunto: [importador/README.md](importador/README.md).
As questões com problema (fórmulas ilegíveis, gabarito faltando) ficam em **Questões → Status: Para revisar**.

## Testes

```bash
npm test                                   # estatísticas e banco (Postgres em memória com PGlite): 53 testes
npm run lint && npm run build
pytest importador                          # importador: 16 testes
node --env-file=.env.local scripts/rls-check.mjs   # contra o Supabase em execução: um usuário não vê dados de outro
```

No Git Bash do Windows o `vitest` pode não achar o runner; use PowerShell ou `cmd` para `npm test`.

## Supabase na nuvem e deploy

1. Crie um projeto em supabase.com; em *Authentication → Providers → Email* deixe a senha mínima em 8 e (para uso pessoal) a
   confirmação de e-mail desligada, e coloque a URL do site em *URL Configuration*.
2. Aplique as migrações: `npx supabase link --project-ref <ref>` e `npx supabase db push` (ou cole
   `supabase/migrations/*.sql` no SQL Editor, na ordem).
3. Na Vercel, importe o repositório e defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (só a chave **anon**; nunca a
   `service_role`). O `vercel.json` faz o rewrite das rotas para o `index.html`.
4. Rode `scripts/rls-check.mjs` contra o projeto novo.

Cuidado: as provas e gabaritos são de bancas e têm direitos próprios; confira os termos antes de abrir o banco ao público.
