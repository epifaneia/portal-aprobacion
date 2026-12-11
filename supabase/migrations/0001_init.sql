-- Portal de aprobación de creatividades: migración inicial
-- Se aplica en el SQL Editor de Supabase o con `supabase db push`.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.piece_status as enum ('pending', 'approved', 'changes_requested');

-- Email del usuario actual, en minúsculas (de las claims del JWT).
create or replace function public.current_email()
returns text
language sql stable
set search_path = ''
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 120),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index projects_owner_idx on public.projects (owner_id);

-- Clientes invitados por email (pueden no tener cuenta todavía).
create table public.project_clients (
  project_id  uuid not null references public.projects (id) on delete cascade,
  email       text not null check (email = lower(email) and email like '%@%'),
  invited_at  timestamptz not null default now(),
  primary key (project_id, email)
);
create index project_clients_email_idx on public.project_clients (email);

create table public.pieces (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.projects (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 200),
  storage_path  text not null unique,
  status        public.piece_status not null default 'pending',
  decided_by    uuid references auth.users (id) on delete set null,
  decided_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index pieces_project_idx on public.pieces (project_id);

create table public.comments (
  id            uuid primary key default gen_random_uuid(),
  piece_id      uuid not null references public.pieces (id) on delete cascade,
  author_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_email  text not null default public.current_email(),
  body          text not null check (char_length(body) between 1 and 2000),
  created_at    timestamptz not null default now()
);
create index comments_piece_idx on public.comments (piece_id, created_at);

-- ---------------------------------------------------------------------------
-- Funciones de acceso (security definer: leen sin RLS y evitan la recursión
-- entre políticas)
-- ---------------------------------------------------------------------------
create or replace function public.is_project_owner(pid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = pid and p.owner_id = auth.uid()
  );
$$;

create or replace function public.is_project_client(pid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.project_clients c
    where c.project_id = pid and c.email = public.current_email()
  );
$$;

create or replace function public.can_access_project(pid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.is_project_owner(pid) or public.is_project_client(pid);
$$;

create or replace function public.can_access_piece(piece uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (select public.can_access_project(p.project_id) from public.pieces p where p.id = piece),
    false
  );
$$;

-- Extrae el project_id de una ruta de Storage "{project_id}/{archivo}".
-- Devuelve null si el primer segmento no es un UUID (así la política no falla).
create or replace function public.project_id_from_path(object_name text)
returns uuid
language sql immutable
set search_path = ''
as $$
  select case
    when split_part(object_name, '/', 1)
         ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.projects        enable row level security;
alter table public.project_clients enable row level security;
alter table public.pieces          enable row level security;
alter table public.comments        enable row level security;

-- Permisos de la Data API, explícitos para no depender de la opción
-- "Grant API access to new tables automatically" del proyecto.
-- anon no recibe nada: toda la app requiere sesión.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete
  on public.projects, public.project_clients, public.pieces, public.comments
  to authenticated;

-- projects: los ven la agencia y los clientes invitados; solo la agencia los gestiona.
-- Ojo: aquí se usa owner_id directamente y no can_access_project(id). La función
-- no ve la fila recién insertada, así que `insert ... returning` fallaría.
create policy "projects_select" on public.projects
  for select to authenticated
  using (owner_id = auth.uid() or public.is_project_client(id));
create policy "projects_insert" on public.projects
  for insert to authenticated with check (owner_id = auth.uid());
create policy "projects_update" on public.projects
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "projects_delete" on public.projects
  for delete to authenticated using (owner_id = auth.uid());

-- project_clients: la agencia gestiona las invitaciones; el cliente ve las suyas.
create policy "clients_select" on public.project_clients
  for select to authenticated
  using (public.is_project_owner(project_id) or email = public.current_email());
create policy "clients_insert" on public.project_clients
  for insert to authenticated with check (public.is_project_owner(project_id));
create policy "clients_delete" on public.project_clients
  for delete to authenticated using (public.is_project_owner(project_id));

-- pieces: lectura para quien tenga acceso; escritura solo para la agencia.
-- El cliente cambia el estado únicamente mediante el RPC set_piece_status.
create policy "pieces_select" on public.pieces
  for select to authenticated using (public.can_access_project(project_id));
create policy "pieces_insert" on public.pieces
  for insert to authenticated with check (public.is_project_owner(project_id));
create policy "pieces_update" on public.pieces
  for update to authenticated
  using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id));
create policy "pieces_delete" on public.pieces
  for delete to authenticated using (public.is_project_owner(project_id));

-- comments: cualquiera con acceso lee y escribe; cada autor borra solo los suyos.
create policy "comments_select" on public.comments
  for select to authenticated using (public.can_access_piece(piece_id));
create policy "comments_insert" on public.comments
  for insert to authenticated
  with check (
    public.can_access_piece(piece_id)
    and author_id = auth.uid()
    and author_email = public.current_email()
  );
create policy "comments_delete" on public.comments
  for delete to authenticated using (author_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RPC: aprobar o pedir cambios (agencia y clientes)
-- ---------------------------------------------------------------------------
create or replace function public.set_piece_status(p_piece_id uuid, p_status public.piece_status)
returns public.pieces
language plpgsql security definer
set search_path = ''
as $$
declare
  result public.pieces;
begin
  if not public.can_access_piece(p_piece_id) then
    raise exception 'No tienes acceso a esta pieza' using errcode = '42501';
  end if;

  update public.pieces
     set status     = p_status,
         decided_by = case when p_status = 'pending' then null else auth.uid() end,
         decided_at = case when p_status = 'pending' then null else now() end
   where id = p_piece_id
  returning * into result;

  return result;
end;
$$;

revoke execute on function public.set_piece_status(uuid, public.piece_status) from public, anon;
grant  execute on function public.set_piece_status(uuid, public.piece_status) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: bucket privado "pieces", rutas "{project_id}/{uuid}.{ext}"
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pieces', 'pieces', false, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "pieces_storage_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'pieces'
         and public.can_access_project(public.project_id_from_path(name)));

create policy "pieces_storage_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pieces'
              and public.is_project_owner(public.project_id_from_path(name)));

create policy "pieces_storage_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pieces'
         and public.is_project_owner(public.project_id_from_path(name)));

-- ---------------------------------------------------------------------------
-- Realtime (los eventos respetan RLS)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.pieces, public.comments;
