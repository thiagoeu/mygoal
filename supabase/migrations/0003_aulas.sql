-- 0003: playlists de videoaulas (YouTube) e o ponto em que o usuário parou em cada aula.
-- Mesmas convenções das anteriores: user_id em tudo, FKs compostas e RLS. Só guarda ids, títulos e progresso, nunca o vídeo.

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  youtube_id text not null check (length(btrim(youtube_id)) > 0),
  titulo text not null check (length(btrim(titulo)) > 0),
  materia_id uuid, -- a playlist sobrevive à matéria excluída
  trilha text, -- id da trilha do catálogo de onde veio (nulo se cadastrada por link)
  ordem int not null default 0, -- posição na lista de playlists (e dentro da trilha)
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, youtube_id),
  foreign key (materia_id, user_id) references public.materias (id, user_id) on delete set null (materia_id)
);
create index playlists_materia on public.playlists (user_id, materia_id);

create table public.aulas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  playlist_id uuid not null,
  video_id text not null check (length(btrim(video_id)) > 0),
  titulo text, -- nulo até o título ser obtido; a tela mostra "Aula N"
  posicao int not null check (posicao >= 1),
  duracao_s int check (duracao_s > 0),
  ponto_s int not null default 0 check (ponto_s >= 0), -- segundo em que o usuário parou
  concluida boolean not null default false,
  ultimo_acesso timestamptz, -- nulo = nunca aberta
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (playlist_id, video_id),
  foreign key (playlist_id, user_id) references public.playlists (id, user_id) on delete cascade
);
create index aulas_playlist on public.aulas (user_id, playlist_id, posicao);
create index aulas_acesso on public.aulas (user_id, ultimo_acesso desc);

alter table public.playlists enable row level security;
alter table public.aulas enable row level security;

create policy playlists_dono on public.playlists for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy aulas_dono on public.aulas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.playlists, public.aulas to authenticated;
