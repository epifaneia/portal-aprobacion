"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Mutaciones. Cada acción valida su entrada con Zod y comprueba la sesión;
// el permiso final lo decide RLS en Postgres.

export type FormState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string };

const projectId = z.uuid();

function fail(message: string): FormState {
  return { status: "error", message };
}

// ---------------------------------------------------------------------------
// Proyectos
// ---------------------------------------------------------------------------

const projectName = z
  .string()
  .trim()
  .min(1, "Ponle un nombre al proyecto.")
  .max(120, "El nombre no puede pasar de 120 caracteres.");

export async function createProject(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = projectName.safeParse(String(formData.get("name") ?? ""));
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({ name: parsed.data })
    .select("id")
    .single();
  if (error) return fail("No se pudo crear el proyecto. Inténtalo de nuevo.");

  revalidatePath("/");
  redirect(`/projects/${data.id}`);
}

// ---------------------------------------------------------------------------
// Invitaciones
// ---------------------------------------------------------------------------

const inviteEmail = z.email("Introduce un email válido.");

export async function inviteClient(
  rawProjectId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = projectId.safeParse(rawProjectId);
  const email = inviteEmail.safeParse(
    String(formData.get("email") ?? "").trim().toLowerCase(),
  );
  if (!id.success) return fail("Proyecto no válido.");
  if (!email.success) return fail(email.error.issues[0].message);

  const user = await getCurrentUser();
  if (email.data === user.email.toLowerCase()) {
    return fail("Ese es tu propio email: ya tienes acceso como agencia.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("project_clients")
    .insert({ project_id: id.data, email: email.data });

  if (error?.code === "23505") return fail("Ese email ya está invitado.");
  if (error?.code === "42501") return fail("Solo la agencia puede invitar.");
  if (error) return fail("No se pudo enviar la invitación.");

  refresh();
  return { status: "ok", message: `Invitado ${email.data}.` };
}

export async function removeClient(rawProjectId: string, email: string) {
  const id = projectId.parse(rawProjectId);
  await getCurrentUser();
  const supabase = await createClient();
  await supabase
    .from("project_clients")
    .delete()
    .eq("project_id", id)
    .eq("email", email.toLowerCase());
  refresh();
}

// ---------------------------------------------------------------------------
// Piezas
// ---------------------------------------------------------------------------

const pieceInput = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Ponle un título a la pieza.")
    .max(200, "El título no puede pasar de 200 caracteres."),
  storagePath: z.string(),
});

/**
 * Registra una pieza cuyo archivo ya se subió a Storage desde el navegador.
 * (Subir desde el navegador evita el límite de tamaño de las funciones de Vercel).
 */
export async function createPiece(
  rawProjectId: string,
  input: { title: string; storagePath: string },
): Promise<FormState> {
  const id = projectId.safeParse(rawProjectId);
  const parsed = pieceInput.safeParse(input);
  if (!id.success) return fail("Proyecto no válido.");
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const pathRe = new RegExp(
    `^${id.data}/[0-9a-f-]{36}\\.(png|jpg|webp|gif)$`,
  );
  if (!pathRe.test(parsed.data.storagePath)) {
    return fail("Ruta de archivo no válida.");
  }

  await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase.from("pieces").insert({
    project_id: id.data,
    title: parsed.data.title,
    storage_path: parsed.data.storagePath,
  });
  if (error?.code === "42501") return fail("Solo la agencia puede subir piezas.");
  if (error) return fail("No se pudo guardar la pieza.");

  refresh();
  return { status: "ok", message: `Subida «${parsed.data.title}».` };
}
