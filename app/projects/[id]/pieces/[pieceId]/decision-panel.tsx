"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { FormMessage } from "@/components/form-message";
import { decide } from "@/lib/actions/pieces";
import type { FormState } from "@/lib/actions/projects";
import type { PieceStatus } from "@/lib/data/projects";

const initialState: FormState = { status: "idle" };

export function DecisionPanel({
  pieceId,
  status,
}: {
  pieceId: string;
  status: PieceStatus;
}) {
  const [state, formAction] = useActionState(decide.bind(null, pieceId), initialState);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-xl border border-foreground/10 p-4"
    >
      <h2 className="font-semibold">Tu decisión</h2>
      <textarea
        name="comment"
        rows={3}
        maxLength={2000}
        placeholder="Comentario (obligatorio si pides cambios)"
        className="resize-y rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/40"
      />
      <div className="flex flex-wrap gap-2">
        <DecisionButton
          value="approved"
          disabled={status === "approved"}
          className="bg-emerald-600 text-white"
        >
          {status === "approved" ? "Aprobada" : "Aprobar"}
        </DecisionButton>
        <DecisionButton
          value="changes_requested"
          className="border border-amber-500 text-amber-800 dark:text-amber-300"
        >
          Pedir cambios
        </DecisionButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

function DecisionButton({
  value,
  disabled,
  className,
  children,
}: {
  value: "approved" | "changes_requested";
  disabled?: boolean;
  className: string;
  children: React.ReactNode;
}) {
  const { pending, data } = useFormStatus();
  const isThis = pending && data?.get("decision") === value;
  return (
    <button
      type="submit"
      name="decision"
      value={value}
      disabled={pending || disabled}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition-opacity disabled:opacity-50 ${className}`}
    >
      {isThis ? "Guardando…" : children}
    </button>
  );
}
