import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { resetToPending } from "@/lib/actions/pieces";
import { getPiece, type PieceDetail } from "@/lib/data/projects";
import { CommentForm } from "./comment-form";
import { DecisionPanel } from "./decision-panel";

const dateTime = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});

export default function PiecePage({
  params,
}: PageProps<"/projects/[id]/pieces/[pieceId]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-6">
      <AppHeader />
      <Suspense fallback={<PieceSkeleton />}>
        <PieceContent params={params} />
      </Suspense>
    </main>
  );
}

async function PieceContent({
  params,
}: {
  params: PageProps<"/projects/[id]/pieces/[pieceId]">["params"];
}) {
  const { id, pieceId } = await params;
  const data = await getPiece(id, pieceId);
  if (!data) notFound();

  const { project, piece, comments, viewer } = data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/projects/${project.id}`}
          className="text-sm text-foreground/60 hover:text-foreground"
        >
          ← {project.name}
        </Link>
        <RealtimeRefresh projectId={project.id} pieceId={piece.id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="relative aspect-square overflow-hidden rounded-xl border border-foreground/10 bg-foreground/5">
          {piece.url ? (
            <Image
              src={piece.url}
              alt={piece.title}
              fill
              unoptimized
              priority
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-contain"
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-sm text-foreground/50">
              Sin vista previa
            </span>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold">{piece.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-foreground/60">
              <StatusBadge status={piece.status} />
              {piece.decided_at && (
                <span>
                  {decidedBy(data)} · {dateTime.format(new Date(piece.decided_at))}
                </span>
              )}
            </div>
          </div>

          {viewer.isOwner ? (
            piece.status !== "pending" && (
              <form
                action={resetToPending.bind(null, piece.id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-foreground/10 p-4 text-sm"
              >
                <span className="text-foreground/70">
                  ¿Has aplicado los cambios? Vuelve a dejarla pendiente de revisión.
                </span>
                <SubmitButton variant="ghost" pendingText="…">
                  Marcar pendiente
                </SubmitButton>
              </form>
            )
          ) : (
            <DecisionPanel pieceId={piece.id} status={piece.status} />
          )}

          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">
              Comentarios{" "}
              <span className="font-normal text-foreground/50">({comments.length})</span>
            </h2>
            {comments.length === 0 ? (
              <p className="text-sm text-foreground/60">Aún no hay comentarios.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {comments.map((c) => {
                  const mine = c.author_id === viewer.id;
                  const role = c.author_id === project.owner_id ? "Agencia" : "Cliente";
                  return (
                    <li
                      key={c.id}
                      className={`flex flex-col gap-1 rounded-xl p-3 text-sm ${
                        mine ? "bg-foreground/10" : "border border-foreground/10"
                      }`}
                    >
                      <span className="text-xs text-foreground/60">
                        <strong className="font-medium text-foreground/80">
                          {mine ? "Tú" : c.author_email}
                        </strong>{" "}
                        · {role} · {dateTime.format(new Date(c.created_at))}
                      </span>
                      <p className="whitespace-pre-wrap">{c.body}</p>
                    </li>
                  );
                })}
              </ol>
            )}
            <CommentForm pieceId={piece.id} />
          </section>
        </div>
      </div>
    </div>
  );
}

/** Texto de "quién decidió", sin exponer emails de auth.users. */
function decidedBy({ piece, project, viewer }: PieceDetail) {
  const verb = piece.status === "approved" ? "Aprobada" : "Cambios pedidos";
  if (piece.decided_by === viewer.id) return `${verb} por ti`;
  if (piece.decided_by === project.owner_id) return `${verb} por la agencia`;
  return `${verb} por el cliente`;
}

function PieceSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="aspect-square animate-pulse rounded-xl bg-foreground/5" />
      <div className="flex flex-col gap-3">
        <div className="h-8 w-48 animate-pulse rounded bg-foreground/10" />
        <div className="h-24 animate-pulse rounded-xl bg-foreground/5" />
      </div>
    </div>
  );
}
