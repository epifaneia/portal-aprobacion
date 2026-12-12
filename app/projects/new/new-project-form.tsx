"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { createProject, type FormState } from "@/lib/actions/projects";

const initialState: FormState = { status: "idle" };

export function NewProjectForm() {
  const [state, formAction] = useActionState(createProject, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="name" className="text-sm font-medium">
        Nombre
      </label>
      <input
        id="name"
        name="name"
        required
        maxLength={120}
        autoFocus
        placeholder="Campaña Navidad 2026"
        className="rounded-lg border border-foreground/15 bg-transparent px-3 py-2 outline-none focus:border-foreground/40"
      />
      <SubmitButton pendingText="Creando…">Crear proyecto</SubmitButton>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
    </form>
  );
}
