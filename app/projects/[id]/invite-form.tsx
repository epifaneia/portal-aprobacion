"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { inviteClient, type FormState } from "@/lib/actions/projects";

const initialState: FormState = { status: "idle" };

export function InviteForm({ projectId }: { projectId: string }) {
  const [state, formAction] = useActionState(
    inviteClient.bind(null, projectId),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="cliente@marca.com"
          aria-label="Email del cliente"
          className="min-w-0 flex-1 rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/40"
        />
        <SubmitButton pendingText="Invitando…">Invitar</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
