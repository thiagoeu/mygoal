import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

export const A = '00000000-0000-0000-0000-00000000000a'
export const B = '00000000-0000-0000-0000-00000000000b'

// Stubs mínimos do que o Supabase fornece e as migrações assumem existir.
const STUBS = `
  create role anon nologin;
  create role authenticated nologin;

  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;

  create schema storage;
  create table storage.buckets (id text primary key, name text not null, public boolean default false);
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text
  );
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;
  grant usage on schema storage to authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;

  insert into auth.users (id) values ('${A}'), ('${B}');
`

export function lerMigracao(nome: string): string {
  return readFileSync(new URL(`../migrations/${nome}`, import.meta.url), 'utf8')
}

/** Cria um Postgres em memória com os stubs e aplica as migrações pedidas. */
export async function criarBanco(...migracoes: string[]): Promise<PGlite> {
  const db = new PGlite()
  await db.exec(STUBS)
  for (const m of migracoes) await db.exec(lerMigracao(m))
  return db
}

/** Esvazia as tabelas entre testes, para reaproveitar o mesmo banco (criá-lo é lento). */
export async function limpar(db: PGlite): Promise<void> {
  const { rows } = await db.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'public'")
  const tabelas = [...rows.map((r) => `public.${r.tablename}`), 'storage.objects']
  await db.exec(`truncate table ${tabelas.join(', ')} cascade`)
}

/** Executa `fn` como o usuário `id`, com o role `authenticated` e a RLS valendo. */
export async function como<T>(db: PGlite, id: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false)`)
  try {
    return await fn()
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`)
  }
}

/** Executa `fn` como visitante sem login (role `anon`). */
export async function comoAnon<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec('set role anon')
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}
