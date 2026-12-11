import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const schemaPath = process.argv[2] ?? new URL("../supabase/migrations/0001_init.sql", import.meta.url);
const db = new PGlite();

// --- Stubs mínimos de Supabase ---
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets(id), name text);
  alter table storage.objects enable row level security;
  create publication supabase_realtime;
  grant usage on schema auth, storage, public to anon, authenticated;
  grant all on storage.objects to authenticated;
`);

await db.exec(readFileSync(schemaPath, 'utf8'));
await db.exec(`grant all on all tables in schema public to anon, authenticated;`);
console.log('✓ schema.sql aplicado sin errores');

const U = {
  A: { sub: '00000000-0000-0000-0000-00000000000a', email: 'agencia@clap.test' },
  C: { sub: '00000000-0000-0000-0000-00000000000c', email: 'Cliente@Marca.test' },
  X: { sub: '00000000-0000-0000-0000-0000000000ff', email: 'otro@nadie.test' },
};
await db.exec(`insert into auth.users values
  ('${U.A.sub}','${U.A.email}'),('${U.C.sub}','${U.C.email}'),('${U.X.sub}','${U.X.email}')`);

let fails = 0;
const check = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++; };

async function as(user, sql, params = []) {
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify(user)]);
  await db.exec('set role authenticated');
  try { return await db.query(sql, params); }
  finally { await db.exec('reset role'); }
}
async function fails_as(user, sql, params = []) {
  try { await as(user, sql, params); return false; } catch { return true; }
}

// Agencia
const pid = (await as(U.A, `insert into projects (name) values ('Campaña Navidad') returning id`)).rows[0].id;
await as(U.A, `insert into project_clients (project_id, email) values ($1::uuid, 'cliente@marca.test')`, [pid]);
const piece = (await as(U.A, `insert into pieces (project_id, title, storage_path)
  values ($1::uuid, 'Banner 1', $1::text || '/a.png') returning id`, [pid])).rows[0].id;
await as(U.A, `insert into storage.objects (bucket_id, name) values ('pieces', $1::text || '/a.png')`, [pid]);
check(true, 'la agencia crea proyecto, invita, sube pieza y objeto en Storage');

// Cliente invitado (email con mayúsculas en el JWT)
check((await as(U.C, `select * from projects`)).rows.length === 1, 'el cliente ve el proyecto invitado');
check((await as(U.C, `select * from pieces`)).rows.length === 1, 'el cliente ve la pieza');
check((await as(U.C, `select * from storage.objects`)).rows.length === 1, 'el cliente ve el objeto de Storage');
await as(U.C, `update pieces set title = 'hackeado' where id = $1`, [piece]);
check((await db.query(`select title from pieces where id = $1`, [piece])).rows[0].title === 'Banner 1',
  'el cliente NO puede hacer UPDATE directo en pieces');
check(await fails_as(U.C, `insert into pieces (project_id, title, storage_path) values ($1::uuid,'x',$1::text||'/x.png')`, [pid]),
  'el cliente NO puede crear piezas');
check(await fails_as(U.C, `insert into storage.objects (bucket_id, name) values ('pieces', $1::text || '/x.png')`, [pid]),
  'el cliente NO puede subir a Storage');
const r = await as(U.C, `select * from set_piece_status($1, 'approved')`, [piece]);
check(r.rows[0].status === 'approved' && r.rows[0].decided_by === U.C.sub, 'el cliente aprueba por RPC (queda decided_by)');
await as(U.C, `insert into comments (piece_id, body) values ($1, '¡Perfecto!')`, [piece]);
check((await as(U.A, `select * from comments`)).rows.length === 1, 'la agencia ve el comentario del cliente');
check(await fails_as(U.C, `insert into comments (piece_id, body, author_email) values ($1, 'x', 'agencia@clap.test')`, [piece]),
  'el cliente NO puede suplantar el email del autor');

// Ajeno
check((await as(U.X, `select * from projects`)).rows.length === 0, 'un usuario ajeno no ve proyectos');
check((await as(U.X, `select * from pieces`)).rows.length === 0, 'un usuario ajeno no ve piezas');
check((await as(U.X, `select * from comments`)).rows.length === 0, 'un usuario ajeno no ve comentarios');
check((await as(U.X, `select * from storage.objects`)).rows.length === 0, 'un usuario ajeno no ve Storage');
check(await fails_as(U.X, `select * from set_piece_status($1, 'changes_requested')`, [piece]),
  'un usuario ajeno NO puede cambiar el estado por RPC');
check(await fails_as(U.X, `insert into comments (piece_id, body) values ($1, 'spam')`, [piece]),
  'un usuario ajeno NO puede comentar');
check(await fails_as(U.X, `insert into project_clients (project_id, email) values ($1::uuid, 'otro@nadie.test')`, [pid]),
  'un usuario ajeno NO puede autoinvitarse');

// Ruta de Storage con basura no rompe la política
await db.exec(`insert into storage.objects (bucket_id, name) values ('pieces', 'no-es-uuid/z.png')`);
check((await as(U.C, `select * from storage.objects`)).rows.length === 1, 'una ruta no-UUID no rompe las políticas');

console.log(fails ? `\n${fails} comprobaciones fallidas` : '\nTodas las comprobaciones pasan');
process.exit(fails ? 1 : 0);
