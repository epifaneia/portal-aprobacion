# Portal de aprobación de creatividades

La agencia sube piezas (banners, posts, logos) a un proyecto e invita al cliente por email. El cliente entra con un enlace mágico, comenta y marca cada pieza como **aprobada** o **con cambios**. Todos ven los cambios en tiempo real.

Está hecho con **Next.js 16 · React 19 · TypeScript · Supabase · Tailwind CSS** y construido con **Claude Code**.

**Demo:** https://portal-aprobacion.vercel.app

## Qué hace

- **Agencia:** crea proyectos, sube piezas (PNG, JPG, WebP o GIF de hasta 10 MB) e invita a clientes por email.
- **Cliente:** ve solo los proyectos a los que le han invitado. En cada pieza puede aprobar o pedir cambios (con comentario obligatorio) y conversar en un hilo.
- **En directo:** el estado y los comentarios aparecen en la otra sesión sin recargar (Supabase Realtime). Si la agencia aplica los cambios, devuelve la pieza a "pendiente".

## Capturas

La agencia sube piezas, invita al cliente y ve el estado de cada pieza en directo:

![Vista de la agencia: subida de piezas, clientes invitados y cuadrícula con estados](docs/agencia.png)

El cliente solo ve los proyectos a los que le han invitado:

![Vista del cliente: cuadrícula con piezas aprobadas, pendientes y con cambios](docs/cliente.png)

_Las piezas son de una marca inventada, generadas para la demo. El email del cliente se ha sustituido en las capturas._

## Arquitectura

- **Autorización en la base de datos.** Todas las tablas tienen RLS: el cliente solo ve los proyectos a los que le han invitado, y un usuario ajeno no ve nada, ni desde la UI ni llamando a la API con su token.
- **Invitación por email, sin tabla de roles.** La agencia es quien crea el proyecto. El cliente es cualquier usuario cuyo email está en `project_clients`. Se le puede invitar antes de que tenga cuenta.
- **Cambios de estado por RPC.** El cliente no puede hacer `UPDATE` sobre las piezas. Aprueba o pide cambios con `set_piece_status`, que comprueba el acceso y registra quién decidió y cuándo.
- **Storage privado.** Las imágenes se guardan en `pieces/{project_id}/…` y las políticas de Storage reutilizan las mismas funciones de acceso.
- **Sesión con `@supabase/ssr`.** El proxy de Next refresca la sesión y el servidor identifica al usuario con `getClaims()`.
- **Subida directa a Storage.** El archivo va del navegador a Supabase, sin pasar por las funciones de Vercel (que tienen un límite de 4,5 MB por petición). Después, una Server Action registra la pieza y, si eso falla, borra el archivo.
- **Realtime sin duplicar lógica.** Un componente cliente se suscribe a `postgres_changes`, que también respeta RLS, y llama a `router.refresh()`. Los datos se siguen leyendo solo en el servidor.

El esquema completo está en [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).

## Puesta en marcha

1. Crea un proyecto en [Supabase](https://supabase.com) y ejecuta `supabase/migrations/0001_init.sql` en el SQL Editor.
2. `cp .env.example .env.local` y rellena la URL y la publishable key.
3. En Supabase → Authentication → URL Configuration, pon tu dominio como Site URL y añade `<dominio>/auth/confirm` y `http://localhost:3000/auth/confirm` a las Redirect URLs.
4. Configura un SMTP propio (Authentication → Emails → SMTP Settings). El correo integrado de Supabase solo permite 2 emails por hora y no deja editar las plantillas.
5. En las plantillas **Magic link** y **Confirm signup**, usa un enlace con `token_hash`. Así el enlace funciona aunque se abra en otro navegador o dispositivo:
   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Entrar</a>
   ```
6. `npm install` y `npm run dev`.

## Tests

```bash
npm run test:rls
```

Aplica la migración en [PGlite](https://pglite.dev) (Postgres en WASM, sin Docker), con stubs de `auth` y `storage`. Comprueba 18 casos con tres usuarios: la agencia, el cliente invitado y un usuario ajeno.

## Cómo lo construí con Claude Code

Lo hice en un fin de semana con [Claude Code](https://claude.com/claude-code), en bloques cortos que terminaban siempre en producción: base y autenticación, proyectos y subidas, flujo del cliente con tiempo real y, por último, la entrega. Mi experiencia previa es en Python. El proyecto sirve para demostrar que puedo trabajar con este stack apoyándome en un agente, sin perder el control de lo que se construye.

Cómo trabajamos:

- **Plan primero y alcance cerrado.** Antes de escribir código acordamos un plan por bloques, cada uno con su criterio de "hecho cuando". Lo que no cabía en el fin de semana quedó en "Siguientes pasos".
- **Reglas del proyecto en `CLAUDE.md`.** Ahí están el stack, los comandos que hay que pasar y las convenciones aprendidas por el camino, para que cada sesión parta de lo que ya se sabe.
- **Verificación en cada paso.** Antes de cada commit se pasan tipos, lint, build y el test de RLS. Cada subida a `main` despliega en Vercel y se prueba en producción con cuentas reales: agencia, cliente y un usuario ajeno.
- **Yo decido lo irreversible.** El agente propone, ejecuta y verifica, pero cada subida a producción, la configuración de cuentas y SMTP y las claves secretas pasan por mí. Las claves nunca pasan por el chat.

Lo que salió del camino:

- **RLS probado antes de tener base de datos.** El test con PGlite detectó un fallo en el primer borrador del esquema. La política SELECT de `projects` usaba una función `security definer` que no ve la fila recién insertada, así que `insert … returning` fallaba. Se corrigió comprobando `owner_id` directamente, y la regla quedó documentada en `CLAUDE.md`.
- **Leer la documentación de la versión instalada.** Next.js 16.5 trae su documentación en `node_modules/next/dist/docs`, y `AGENTS.md` obliga a consultarla. Gracias a eso se usaron `proxy.ts` (antes `middleware.ts`), Cache Components con `<Suspense>` y `refresh()`.
- **El build de Vercel falló al no tener variables de entorno.** El prerender llamaba a Supabase antes de leer las cookies. Se arregló leyendo `cookies()` primero, y desde entonces se comprueba que el build funciona sin variables.
- **Errores reales en producción, reproducidos en local.** Los logs de Vercel mostraban `Date.now()` durante el prerender: con Partial Prefetching, `auth-js` comprobaba la caducidad del JWT. Se reprodujo con un Supabase simulado y una sesión falsa (3 errores) y se corrigió con `await io()` (0 errores).
- **El enlace mágico fallaba al abrirlo en otra ventana.** El flujo PKCE guarda una clave en el navegador que pidió el enlace. Se pasó a plantillas con `token_hash`, que se verifican en el servidor. Antes hubo que pasar a un SMTP propio, porque el correo integrado de Supabase solo permite 2 emails por hora.
- **Detalles que solo aparecen usándolo.** Al probarlo salieron un punto final que se colaba al copiar el email invitado y un enlace para el cliente que apuntaba a la URL de un despliegue concreto en lugar del dominio público. Los dos se corrigieron.

## Siguientes pasos (fuera del alcance del fin de semana)

- Versiones de una misma pieza, y renombrar o borrar piezas.
- Enviar la invitación y los cambios de estado por email (hoy la agencia comparte el enlace).
- Organizaciones y equipos.
- Anotaciones sobre la imagen.
