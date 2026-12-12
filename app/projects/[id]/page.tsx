import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { StatusBadge } from "@/components/status-badge";
import { getProject, type PieceWithUrl } from "@/lib/data/projects";
import { ClientsPanel } from "./clients-panel";
import { UploadForm } from "./upload-form";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-6">
      <AppHeader />
      <Suspense fallback={<ProjectSkeleton />}>
        <ProjectContent params={params} />
      </Suspense>
    </main>
  );
}

async function ProjectContent({
  params,
}: {
  params: PageProps<"/projects/[id]">["params"];
}) {
  const { id } = await params;
  const data = await getProject(id);
  if (!data) notFound();

  const { project, isOwner, pieces, clients } = data;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-foreground/60 hover:text-foreground">
          ← Proyectos
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <span className="rounded-full border border-foreground/15 px-2 py-0.5 text-xs text-foreground/70">
            {isOwner ? "Eres la agencia" : "Eres cliente"}
          </span>
          <span className="ml-auto">
            <RealtimeRefresh projectId={project.id} />
          </span>
        </div>
      </div>

      {isOwner && (
        <div className="grid gap-4 md:grid-cols-2">
          <UploadForm projectId={project.id} />
          <ClientsPanel projectId={project.id} clients={clients} />
        </div>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold">
          Piezas <span className="font-normal text-foreground/50">({pieces.length})</span>
        </h2>
        {pieces.length === 0 ? (
          <p className="rounded-xl border border-dashed border-foreground/20 p-6 text-center text-sm text-foreground/60">
            {isOwner
              ? "Sube la primera pieza para que el cliente pueda revisarla."
              : "La agencia todavía no ha subido piezas a este proyecto."}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {pieces.map((piece) => (
              <PieceCard key={piece.id} projectId={project.id} piece={piece} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PieceCard({ projectId, piece }: { projectId: string; piece: PieceWithUrl }) {
  return (
    <li>
      <Link
        href={`/projects/${projectId}/pieces/${piece.id}`}
        className="flex h-full flex-col overflow-hidden rounded-xl border border-foreground/10 transition-colors hover:border-foreground/30"
      >
        <div className="relative aspect-square bg-foreground/5">
          {piece.url ? (
            // unoptimized: las URLs firmadas cambian en cada carga y no compensa
            // pasarlas por el optimizador de imágenes de Vercel.
            <Image
              src={piece.url}
              alt={piece.title}
              fill
              unoptimized
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover"
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-xs text-foreground/50">
              Sin vista previa
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1.5 p-3">
          <span className="truncate text-sm font-medium" title={piece.title}>
            {piece.title}
          </span>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <StatusBadge status={piece.status} />
            {piece.commentCount > 0 && (
              <span className="whitespace-nowrap text-xs text-foreground/60">
                {piece.commentCount} {piece.commentCount === 1 ? "comentario" : "comentarios"}
              </span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}

function ProjectSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-64 animate-pulse rounded bg-foreground/10" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-square animate-pulse rounded-xl bg-foreground/5" />
        ))}
      </div>
    </div>
  );
}
