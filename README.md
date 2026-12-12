# Portal de aprobación de creatividades

La agencia sube piezas (banners, posts, logos) a un proyecto e invita al cliente por email. El cliente entra con un enlace mágico, comenta y marca cada pieza como **aprobada** o **con cambios**. Todos ven los cambios en tiempo real.

Está hecho con **Next.js 16 · React 19 · TypeScript · Supabase · Tailwind CSS** y construido con **Claude Code**.

> 🚧 En construcción. Hecho: autenticación, esquema con RLS, proyectos, subida de piezas e invitaciones. Siguiente: vista del cliente (aprobar, pedir cambios y comentarios en tiempo real).
>
> Demo: https://portal-aprobacion.vercel.app

## Arquitectura

- **Autorización en la base de datos.** Todas las tablas tienen RLS: el cliente solo ve los proyectos a los que le han invitado, y un usuario ajeno no ve nada, ni desde la UI ni llamando a la API con su token.
- **Invitación por email, sin tabla de roles.** La agencia es quien crea el proyecto. El cliente es cualquier usuario cuyo email está en `project_clients`. Se le puede invitar antes de que tenga cuenta.
- **Cambios de estado por RPC.** El cliente no puede hacer `UPDATE` sobre las piezas. Aprueba o pide cambios con `set_piece_status`, que comprueba el acceso y registra quién decidió y cuándo.
- **Storage privado.** Las imágenes se guardan en `pieces/{project_id}/…` y las políticas de Storage reutilizan las mismas funciones de acceso.
- **Sesión con `@supabase/ssr`.** El proxy de Next refresca la sesión y el servidor identifica al usuario con `getClaims()`.

El esquema completo está en [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).

## Puesta en marcha

1. Crea un proyecto en [Supabase](https://supabase.com) y ejecuta `supabase/migrations/0001_init.sql` en el SQL Editor.
2. `cp .env.example .env.local` y rellena la URL y la publishable key.
3. En Supabase → Authentication → URL Configuration, añade `http://localhost:3000/auth/confirm` a las Redirect URLs.
4. `npm install` y `npm run dev`.

## Tests

```bash
npm run test:rls
```

Aplica la migración en [PGlite](https://pglite.dev) (Postgres en WASM, sin Docker), con stubs de `auth` y `storage`. Comprueba 18 casos con tres usuarios: la agencia, el cliente invitado y un usuario ajeno.

## Cómo lo construí con Claude Code

_Pendiente: se completa al terminar el proyecto._

- Notas de partida: el test de RLS detectó un fallo en el primer borrador del esquema. La política SELECT de `projects` usaba una función `security definer` que no ve la fila recién insertada, así que `insert … returning` fallaba. Se corrigió comprobando `owner_id` directamente, y la regla quedó documentada en `CLAUDE.md`.

## Siguientes pasos (fuera del alcance del fin de semana)

- Versiones de una misma pieza.
- Notificaciones por email al cambiar el estado.
- Organizaciones y equipos.
- Anotaciones sobre la imagen.
