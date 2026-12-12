"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { inviteClient, type FormState } from "@/lib/actions/projects";
import { publicSiteUrl } from "@/lib/site-url";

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
      {state.status === "ok" && <ShareLink />}
    </form>
  );
}

/** La app no envía emails de invitación: la agencia comparte este enlace. */
function ShareLink() {
  const [copied, setCopied] = useState(false);
  // Solo se pinta tras invitar (en el cliente); el fallback cubre el envío sin JS.
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const url = `${publicSiteUrl(origin)}/login`;

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-foreground/5 p-3 text-sm">
      <span className="text-foreground/70">
        No se envía ningún email. Comparte este enlace con tu cliente para que
        entre con el email invitado:
      </span>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate">{url}</code>
        <button
          type="button"
          onClick={copy}
          className="rounded-lg border border-foreground/20 px-2 py-1 text-xs hover:bg-foreground/5"
        >
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}
