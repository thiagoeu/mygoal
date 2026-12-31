-- 0001: acompanhamento de estudo (matérias, tópicos, sessões e metas).
--
-- Convenções (ver openspec/changes/mvp-plataforma-estudos/design.md):
--  * toda tabela tem user_id e unique (id, user_id);
--  * as relações usam FK composta (x_id, user_id), para que um usuário nunca
--    consiga ligar um registro dele a um registro de outro;
--  * RLS habilitada em tudo: cada usuário só enxerga e altera o que é dele.

create table public.materias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null check (length(btrim(nome)) > 0),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
-- nome único por usuário, sem diferenciar maiúsculas de minúsculas nem espaços nas pontas
create unique index materias_nome_unico on public.materias (user_id, lower(btrim(nome)));

create table public.topicos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  materia_id uuid not null,
  nome text not null check (length(btrim(nome)) > 0),
  concluido boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (materia_id, user_id) references public.materias (id, user_id) on delete cascade
);
create index topicos_materia on public.topicos (materia_id, user_id);

create table public.sessoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  materia_id uuid not null,
  data date not null,
  minutos int not null check (minutos between 0 and 1440),
  questoes int not null default 0,
  acertos int not null default 0,
  observacao text,
  created_at timestamptz not null default now(),
  check (questoes >= 0 and acertos between 0 and questoes),
  check (minutos > 0 or questoes > 0),
  -- O servidor está em UTC: a folga de 1 dia evita recusar "hoje" em fusos adiantados.
  -- A regra exata ("não pode ser futura") fica na interface, com a data local.
  check (data <= current_date + 1),
  unique (id, user_id),
  foreign key (materia_id, user_id) references public.materias (id, user_id) on delete cascade
);
create index sessoes_user_data on public.sessoes (user_id, data desc);
create index sessoes_materia on public.sessoes (materia_id, user_id);

-- Uma linha por usuário. Valor nulo quer dizer "sem meta".
-- A meta de horas é guardada em minutos (de 30 a 10080, em passos de 30).
create table public.metas (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  meta_minutos int check (meta_minutos between 30 and 10080 and meta_minutos % 30 = 0),
  meta_questoes int check (meta_questoes between 1 and 5000),
  meta_acerto int check (meta_acerto between 1 and 100)
);

-- RLS: cada usuário lê, cria, altera e exclui só o que é dele.
alter table public.materias enable row level security;
alter table public.topicos enable row level security;
alter table public.sessoes enable row level security;
alter table public.metas enable row level security;

create policy materias_dono on public.materias for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy topicos_dono on public.topicos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sessoes_dono on public.sessoes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy metas_dono on public.metas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Privilégios explícitos: não dependem dos defaults do projeto Supabase.
grant select, insert, update, delete on public.materias, public.topicos, public.sessoes, public.metas
  to authenticated;
