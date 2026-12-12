@AGENTS.md

# Portal de aprobación de creatividades

La agencia sube piezas a un proyecto e invita al cliente por email. El cliente entra con un enlace mágico, comenta y aprueba o pide cambios. El plan de trabajo está en `../PLAN.md`, fuera del repositorio (solo existe en local).

## Stack

- **Next.js 16.5**, App Router, con `cacheComponents` y `partialPrefetching` activos. Lee la documentación de `node_modules/next/dist/docs/` antes de usar una API.
- **TypeScript** en modo strict, **React 19** y **Tailwind CSS 4**.
- **Supabase** (Postgres, Auth, Storage y Realtime) a través de `@supabase/ssr`.
- **Zod 4** para validar la entrada en Server Actions.

## Comandos

- `npm run dev`: servidor de desarrollo.
- `npm run lint`, `npm run typecheck` y `npm run build`: pásalos antes de dar algo por terminado.
- `npm run test:rls`: aplica la migración en PGlite y prueba las políticas RLS. No necesita Docker ni Supabase.

## Convenciones

- **La autorización vive en Postgres (RLS).** El proxy y la UI solo redirigen u ocultan cosas. Cualquier tabla nueva lleva políticas RLS y casos en `tests/rls.test.mjs`.
- Los cambios de esquema van en una **migración nueva** dentro de `supabase/migrations/`. No se editan las ya aplicadas. Después se actualiza `types/database.ts` (regenerándolo con `supabase gen types` cuando haya proyecto).
- Las políticas SELECT no deben depender de funciones `security definer` que consulten la **misma** tabla, porque rompen `insert ... returning`. Hay un ejemplo en `projects_select`.
- El cliente nunca hace `UPDATE` en `pieces`. Cambia el estado con `supabase.rpc('set_piece_status', ...)`.
- Clientes de Supabase:
  - `lib/supabase/server.ts` para Server Components, Server Actions y Route Handlers.
  - `lib/supabase/client.ts` solo para Client Components (Realtime).
  - Crea siempre uno por petición.
- Identidad en el servidor: `getCurrentUser()` de `lib/auth.ts`, que usa `getClaims()`. Nunca `getSession()`.
- Con Cache Components, cualquier componente que lea cookies o la sesión va dentro de `<Suspense>`.
- `createClient()` del servidor hace `await io()` tras `cookies()`. No lo quites: sin él, el prerender de Partial Prefetching llega a `Date.now()` dentro de `auth-js`.
- Las rutas con `[param]` leen `params` dentro de `<Suspense>` (no hay `generateStaticParams`).
- Tiempo real: `<RealtimeRefresh>` se suscribe a `postgres_changes` y llama a `router.refresh()`. No dupliques la lectura de datos en el cliente.
- Subidas: del navegador directamente a Storage (por el límite de 4,5 MB de Vercel) y, después, la Server Action `createPiece`.
- Las Server Actions validan con Zod, comprueban la sesión y devuelven un estado tipado. No lanzan errores hacia la UI.
- La interfaz está en español.
