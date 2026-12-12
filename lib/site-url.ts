/**
 * URL pública del portal para enlaces que se comparten (p. ej. con el cliente).
 *
 * Orden: NEXT_PUBLIC_SITE_URL si está fijada; si no, el dominio de producción
 * que Vercel expone en el build; y, en local, el origen actual. Así el enlace
 * no apunta a una URL de despliegue concreta (que Vercel puede proteger).
 */
export function publicSiteUrl(currentOrigin: string): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const production = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
  if (production) return `https://${production}`;
  return currentOrigin;
}
