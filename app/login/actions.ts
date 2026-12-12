"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string };

const emailSchema = z.email("Introduce un email válido.");

export async function sendMagicLink(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = emailSchema.safeParse(
    String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
  );
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0].message };
  }
  const email = parsed.data;

  // En producción, fija NEXT_PUBLIC_SITE_URL. La URL debe estar además en
  // Supabase → Authentication → URL Configuration → Redirect URLs.
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ?? (await headers()).get("origin");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });

  if (error) {
    // Queda en los logs de Vercel (Functions) para poder diagnosticarlo.
    console.error("signInWithOtp falló", {
      code: error.code,
      status: error.status,
      message: error.message,
    });

    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return {
        status: "error",
        message:
          "Se ha alcanzado el límite de emails de Supabase (en el plan gratuito " +
          "son muy pocos por hora). Espera un rato y vuelve a intentarlo.",
      };
    }
    return {
      status: "error",
      message: "No se pudo enviar el enlace. Inténtalo de nuevo en un minuto.",
    };
  }

  return { status: "sent", email };
}
