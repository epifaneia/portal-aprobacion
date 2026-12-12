"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { addComment } from "@/lib/actions/pieces";
import type { FormState } from "@/lib/actions/projects";

const initialState: FormState = { status: "idle" };

export function CommentForm({ pieceId }: { pieceId: string }) {
  const [state, formAction] = useActionState(addComment.bind(null, pieceId), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <textarea
        name="body"
        rows={2}
        required
        maxLength={2000}
        placeholder="Escribe un comentario…"
        aria-label="Nuevo comentario"
        className="resize-y rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/40"
      />
      <div className="flex items-center justify-between gap-2">
        {state.status === "error" ? <FormMessage state={state} /> : <span />}
        <SubmitButton pendingText="Enviando…">Comentar</SubmitButton>
      </div>
    </form>
  );
}
