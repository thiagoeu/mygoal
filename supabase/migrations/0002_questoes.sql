-- 0002: banco de questões (provas, textos, questões e respostas) e armazenamento de imagens.
-- Mesmas convenções da 0001: user_id em tudo, FKs compostas e RLS.

create table public.provas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  banca text not null check (length(btrim(banca)) > 0),
  orgao text not null,
  cargo text not null,
  ano int not null check (ano between 1980 and 2100),
  tipo text, -- tipo ou cor da prova
  arquivo_hash text not null, -- SHA-256 do PDF da prova
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, arquivo_hash)
);

create table public.textos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  prova_id uuid not null,
  conteudo text not null,
  imagens text[] not null default '{}', -- caminhos no Storage
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (prova_id, user_id) references public.provas (id, user_id) on delete cascade
);

create table public.questoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  prova_id uuid not null,
  numero int not null check (numero > 0),
  materia_id uuid, -- nulo só enquanto a questão está em "revisar"
  topico_id uuid,  -- nulo = "sem assunto"
  -- Com topico_id preenchido: false = "sugerido", true = "confirmado".
  -- Se o tópico for excluído a flag pode ficar true com topico_id nulo, e isso é
  -- inofensivo: topico_id nulo sempre significa "sem assunto".
  assunto_confirmado boolean not null default false,
  tipo text not null check (tipo in ('multipla_escolha', 'certo_errado')),
  enunciado text not null check (length(btrim(enunciado)) > 0),
  alternativas jsonb, -- {"A": "...", ...}; nulo em certo ou errado
  gabarito text check (gabarito in ('A', 'B', 'C', 'D', 'E')), -- em certo ou errado: C ou E
  anulada boolean not null default false,
  status text not null default 'revisar' check (status in ('ok', 'revisar')),
  motivo_revisao text,
  texto_id uuid,
  imagens text[] not null default '{}',
  hash text not null, -- enunciado + alternativas normalizados
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, hash),
  unique (prova_id, numero),
  check (tipo <> 'certo_errado' or gabarito is null or gabarito in ('C', 'E')),
  check (tipo <> 'multipla_escolha' or gabarito is null or (alternativas is not null and alternativas ? gabarito)),
  -- Nenhuma questão "ok" fica sem matéria ou sem gabarito, mesmo com erro no importador ou na interface.
  check (status <> 'ok' or (materia_id is not null and (anulada or gabarito is not null))),
  foreign key (prova_id, user_id) references public.provas (id, user_id) on delete cascade,
  foreign key (materia_id, user_id) references public.materias (id, user_id) on delete cascade,
  -- A lista de colunas é necessária: sem ela o Postgres tentaria anular também o user_id.
  foreign key (topico_id, user_id) references public.topicos (id, user_id) on delete set null (topico_id),
  foreign key (texto_id, user_id) references public.textos (id, user_id) on delete set null (texto_id)
);
create index questoes_materia on public.questoes (user_id, materia_id);
create index questoes_status on public.questoes (user_id, status);
create index questoes_topico on public.questoes (topico_id, user_id);

create table public.respostas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  questao_id uuid not null,
  resposta text not null check (resposta in ('A', 'B', 'C', 'D', 'E')),
  correta boolean not null default false, -- sempre recalculada pelo gatilho; o cliente não decide
  respondida_em timestamptz not null default clock_timestamp(),
  unique (id, user_id),
  foreign key (questao_id, user_id) references public.questoes (id, user_id) on delete cascade
);
create index respostas_user_data on public.respostas (user_id, respondida_em desc);
create index respostas_questao on public.respostas (questao_id, user_id);

-- Antes de inserir uma resposta: valida a questão e calcula `correta` a partir do gabarito.
create function public.respostas_antes_de_inserir() returns trigger
language plpgsql set search_path = public as $$
declare
  q public.questoes;
begin
  select * into q from public.questoes where id = new.questao_id and user_id = new.user_id;
  if not found then
    raise exception 'questão não encontrada';
  end if;
  if q.status <> 'ok' or q.anulada then
    raise exception 'a questão não está disponível para resposta';
  end if;
  if q.tipo = 'certo_errado' and new.resposta not in ('C', 'E') then
    raise exception 'resposta inválida para questão de certo ou errado';
  end if;
  if q.tipo = 'multipla_escolha' and not (q.alternativas ? new.resposta) then
    raise exception 'resposta inválida: a questão não tem essa alternativa';
  end if;
  new.correta := (new.resposta = q.gabarito);
  return new;
end $$;

create trigger respostas_antes_de_inserir before insert on public.respostas
  for each row execute function public.respostas_antes_de_inserir();

-- Ao corrigir o gabarito, recalcula as respostas já dadas. Roda como dono da função (security
-- definer) porque o usuário não tem UPDATE em respostas: uma resposta confirmada não muda.
create function public.questoes_gabarito_alterado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.respostas
     set correta = coalesce(resposta = new.gabarito, false)
   where questao_id = new.id and user_id = new.user_id;
  return new;
end $$;

create trigger questoes_gabarito_alterado after update of gabarito on public.questoes
  for each row when (old.gabarito is distinct from new.gabarito)
  execute function public.questoes_gabarito_alterado();

-- Monta uma lista de estudo: só questões "ok" e não anuladas, sorteadas, de 1 a 100.
-- Roda como o usuário (security invoker), então a RLS limita tudo ao que é dele.
create function public.montar_lista(
  p_banca text default null,
  p_materia uuid default null,
  p_topico uuid default null,
  p_ano int default null,
  p_qtd int default 20,
  p_somente_nao_resolvidas boolean default false,
  p_somente_erradas boolean default false
) returns setof public.questoes
language sql set search_path = public as $$
  select q.*
    from public.questoes q
    join public.provas p on p.id = q.prova_id and p.user_id = q.user_id
   where q.status = 'ok'
     and not q.anulada
     and (p_banca is null or lower(p.banca) = lower(p_banca))
     and (p_materia is null or q.materia_id = p_materia)
     and (p_topico is null or q.topico_id = p_topico)
     and (p_ano is null or p.ano = p_ano)
     and (not p_somente_nao_resolvidas
          or not exists (select 1 from public.respostas r where r.questao_id = q.id))
     and (not p_somente_erradas
          or coalesce((select not r.correta
                         from public.respostas r
                        where r.questao_id = q.id
                        order by r.respondida_em desc, r.id desc
                        limit 1), false))
   order by random()
   limit least(greatest(p_qtd, 1), 100)
$$;

-- RLS
alter table public.provas enable row level security;
alter table public.textos enable row level security;
alter table public.questoes enable row level security;
alter table public.respostas enable row level security;

create policy provas_dono on public.provas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy textos_dono on public.textos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy questoes_dono on public.questoes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- respostas: sem policy nem privilégio de UPDATE, então uma resposta confirmada não muda.
create policy respostas_leitura on public.respostas for select to authenticated using (user_id = auth.uid());
create policy respostas_insercao on public.respostas for insert to authenticated with check (user_id = auth.uid());
create policy respostas_exclusao on public.respostas for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.provas, public.textos, public.questoes to authenticated;
grant select, insert, delete on public.respostas to authenticated;
grant execute on function public.montar_lista to authenticated;

-- Imagens das questões: bucket privado, uma pasta por usuário ({user_id}/{prova_id}/arquivo.png).
insert into storage.buckets (id, name, public) values ('questoes-img', 'questoes-img', false)
  on conflict (id) do nothing;

create policy questoes_img_leitura on storage.objects for select to authenticated
  using (bucket_id = 'questoes-img' and (storage.foldername(name))[1] = auth.uid()::text);
create policy questoes_img_insercao on storage.objects for insert to authenticated
  with check (bucket_id = 'questoes-img' and (storage.foldername(name))[1] = auth.uid()::text);
create policy questoes_img_alteracao on storage.objects for update to authenticated
  using (bucket_id = 'questoes-img' and (storage.foldername(name))[1] = auth.uid()::text);
create policy questoes_img_exclusao on storage.objects for delete to authenticated
  using (bucket_id = 'questoes-img' and (storage.foldername(name))[1] = auth.uid()::text);
