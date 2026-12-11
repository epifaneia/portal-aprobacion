import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
};

/**
 * Devuelve el usuario de la sesión (JWT validado con getClaims) o redirige a
 * /login. Lee cookies: en un Server Component, llámalo dentro de <Suspense>.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    redirect("/login");
  }

  return { id: claims.sub, email: claims.email ?? "" };
}
