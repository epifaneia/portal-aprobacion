import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { listProjects, type ProjectSummary } from "@/lib/data/projects";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-6">
      <AppHeader />
      <Suspense fallback={<ListSkeleton />}>
        <ProjectLists />
      </Suspense>
    </main>
  );
}

async function ProjectLists() {
  const { mine, shared } = await listProjects();

  return (
    <>
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Mis proyectos</h2>
          <Link
            href="/projects/new"
            className="rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background"
          >
            Nuevo proyecto
          </Link>
        </div>
        {mine.length === 0 ? (
          <Empty>
            Aún no has creado ningún proyecto. Crea uno para subir piezas e
            invitar a tu cliente.
          </Empty>
        ) : (
          <ProjectGrid projects={mine} />
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold">Compartidos conmigo</h2>
        {shared.length === 0 ? (
          <Empty>
            Cuando una agencia te invite a un proyecto con tu email, aparecerá
            aquí.
          </Empty>
        ) : (
          <ProjectGrid projects={shared} />
        )}
      </section>
    </>
  );
}

function ProjectGrid({ projects }: { projects: ProjectSummary[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <li key={p.id}>
          <Link
            href={`/projects/${p.id}`}
            className="flex h-full flex-col gap-2 rounded-xl border border-foreground/10 p-4 transition-colors hover:border-foreground/30"
          >
            <span className="font-medium">{p.name}</span>
            <span className="text-sm text-foreground/60">{summary(p)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function summary({ total, counts }: ProjectSummary) {
  if (total === 0) return "Sin piezas todavía";
  const parts = [plural(total, "pieza", "piezas")];
  if (counts.approved) parts.push(plural(counts.approved, "aprobada", "aprobadas"));
  if (counts.changes_requested) parts.push(`${counts.changes_requested} con cambios`);
  if (counts.pending) parts.push(plural(counts.pending, "pendiente", "pendientes"));
  return parts.join(" · ");
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-foreground/20 p-6 text-center text-sm text-foreground/60">
      {children}
    </p>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-foreground/5" />
      ))}
    </div>
  );
}
