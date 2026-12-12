import { SubmitButton } from "@/components/submit-button";
import { removeClient } from "@/lib/actions/projects";
import type { ProjectDetail } from "@/lib/data/projects";
import { InviteForm } from "./invite-form";

const dateFormat = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });

export function ClientsPanel({
  projectId,
  clients,
}: {
  projectId: string;
  clients: ProjectDetail["clients"];
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-foreground/10 p-4">
      <h2 className="font-semibold">Clientes</h2>
      <p className="text-sm text-foreground/70">
        Añade el email de tu cliente y compártele el enlace del portal: al
        entrar con ese email verá este proyecto.
      </p>
      <InviteForm projectId={projectId} />
      {clients.length > 0 && (
        <ul className="flex flex-col divide-y divide-foreground/10 text-sm">
          {clients.map((c) => (
            <li key={c.email} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 truncate">
                {c.email}
                <span className="ml-2 text-xs text-foreground/50">
                  {dateFormat.format(new Date(c.invited_at))}
                </span>
              </span>
              <form action={removeClient.bind(null, projectId, c.email)}>
                <SubmitButton variant="ghost" pendingText="Quitando…">
                  Quitar
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
