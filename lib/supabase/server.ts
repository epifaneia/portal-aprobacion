import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { supabaseEnv } from "./env";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * Crea uno nuevo en cada petición: nunca lo compartas entre peticiones.
 */
export async function createClient() {
  // cookies() primero: así el prerender se detiene aquí (la ruta es dinámica)
  // y el build no necesita las variables de Supabase.
  const cookieStore = await cookies();
  // io(): lo que sigue es E/S real (red, y Date.now() para la caducidad del
  // JWT). Sin esto, el prerender con cookies de Partial Prefetching llega a
  // Date.now() dentro de auth-js y Next lo marca como error.
  await io();
  const { url, key } = supabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Llamado desde un Server Component, donde no se pueden escribir
          // cookies. No pasa nada: el proxy ya refresca la sesión.
        }
      },
    },
  });
}
