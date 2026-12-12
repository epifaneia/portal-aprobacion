"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./projects";

// Decisiones y comentarios sobre una pieza. El estado solo cambia por el RPC
// set_piece_status (el cliente no tiene UPDATE sobre pieces); RLS decide quién.

const pieceId = z.uuid();

const commentBody = z
  .string()
  .trim()
  .max(2000, "El comentario no puede pasar de 2000 caracteres.");

const decisionInput = z
  .object({
    decision: z.enum(["approved", "changes_requested"]),
    comment: commentBody,
  })
  .refine((d) => d.decision !== "changes_requested" || d.comment.length > 0, {
    message: "Cuenta qué cambiarías: el comentario es obligatorio al pedir cambios.",
  });

function fail(message: string): FormState {
  return { status: "error", message };
}

/** Aprobar o pedir cambios (con comentario opcional u obligatorio). */
export async function decide(
  rawPieceId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = pieceId.safeParse(rawPieceId);
  const input = decisionInput.safeParse({
    decision: formData.get("decision"),
    comment: String(formData.get("comment") ?? ""),
  });
  if (!id.success) return fail("Pieza no válida.");
  if (!input.success) return fail(input.error.issues[0].message);

  await getCurrentUser();
  const supabase = await createClient();

  if (input.data.comment) {
    const { error } = await supabase
      .from("comments")
      .insert({ piece_id: id.data, body: input.data.comment });
    if (error) return fail("No se pudo guardar el comentario.");
  }

  const { error } = await supabase.rpc("set_piece_status", {
    p_piece_id: id.data,
    p_status: input.data.decision,
  });
  if (error?.code === "42501") return fail("No tienes acceso a esta pieza.");
  if (error) return fail("No se pudo guardar la decisión.");

  refresh();
  return {
    status: "ok",
    message:
      input.data.decision === "approved" ? "Pieza aprobada." : "Cambios pedidos.",
  };
}

/** La agencia devuelve la pieza a "pendiente" (p. ej., tras aplicar cambios). */
export async function resetToPending(rawPieceId: string) {
  const id = pieceId.parse(rawPieceId);
  await getCurrentUser();
  const supabase = await createClient();
  await supabase.rpc("set_piece_status", { p_piece_id: id, p_status: "pending" });
  refresh();
}

export async function addComment(
  rawPieceId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = pieceId.safeParse(rawPieceId);
  const body = commentBody
    .min(1, "Escribe algo antes de enviar.")
    .safeParse(String(formData.get("body") ?? ""));
  if (!id.success) return fail("Pieza no válida.");
  if (!body.success) return fail(body.error.issues[0].message);

  await getCurrentUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .insert({ piece_id: id.data, body: body.data });
  if (error) return fail("No se pudo enviar el comentario.");

  refresh();
  return { status: "ok", message: "Comentario enviado." };
}
