/**
 * Variables públicas de Supabase. Se leen de forma explícita (no con
 * process.env[name]) para que Next.js las incruste en el bundle del cliente.
 */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // La integración Supabase ↔ Vercel puede inyectar una u otra según la versión.
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
        "Copia .env.example a .env.local y rellénalo.",
    );
  }

  return { url, key };
}
