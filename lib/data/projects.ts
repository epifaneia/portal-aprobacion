import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Enums, Tables } from "@/types/database";

// Lecturas del servidor. La autorización la hace RLS: cada consulta devuelve
// solo lo que el usuario de la sesión puede ver.

export type PieceStatus = Enums<"piece_status">;
export type StatusCounts = Record<PieceStatus, number>;

export type ProjectSummary = {
  id: string;
  name: string;
  createdAt: string;
  isOwner: boolean;
  total: number;
  counts: StatusCounts;
};

export type PieceWithUrl = Tables<"pieces"> & {
  url: string | null;
  commentCount: number;
};

export type PieceDetail = {
  project: Pick<Tables<"projects">, "id" | "name" | "owner_id">;
  piece: Tables<"pieces"> & { url: string | null };
  comments: Tables<"comments">[];
  viewer: { id: string; isOwner: boolean };
};

export type ProjectDetail = {
  project: Tables<"projects">;
  isOwner: boolean;
  pieces: PieceWithUrl[];
  clients: Pick<Tables<"project_clients">, "email" | "invited_at">[];
};

const SIGNED_URL_TTL = 60 * 60; // 1 h
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_RE.test(value);
}

function countStatuses(pieces: { status: PieceStatus }[]): StatusCounts {
  const counts: StatusCounts = { pending: 0, approved: 0, changes_requested: 0 };
  for (const piece of pieces) counts[piece.status]++;
  return counts;
}

/** Proyectos visibles para el usuario, separados en propios y compartidos. */
export async function listProjects() {
  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("id, name, owner_id, created_at, pieces(status)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`No se pudieron cargar los proyectos: ${error.message}`);

  const projects: ProjectSummary[] = data.map((p) => ({
    id: p.id,
    name: p.name,
    createdAt: p.created_at,
    isOwner: p.owner_id === user.id,
    total: p.pieces.length,
    counts: countStatuses(p.pieces),
  }));

  return {
    mine: projects.filter((p) => p.isOwner),
    shared: projects.filter((p) => !p.isOwner),
  };
}

/** Un proyecto con sus piezas (con URL firmada) y, si eres la agencia, sus clientes. */
export async function getProject(id: string): Promise<ProjectDetail | null> {
  if (!isUuid(id)) return null;

  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data: project, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar el proyecto: ${error.message}`);
  if (!project) return null; // no existe o RLS no te deja verlo

  const isOwner = project.owner_id === user.id;

  const [piecesRes, clientsRes] = await Promise.all([
    supabase
      .from("pieces")
      .select("*, comments(count)")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_clients")
      .select("email, invited_at")
      .eq("project_id", id)
      .order("invited_at"),
  ]);
  if (piecesRes.error) throw new Error(piecesRes.error.message);
  if (clientsRes.error) throw new Error(clientsRes.error.message);

  const pieces = piecesRes.data;
  const urls = new Map<string, string>();
  if (pieces.length > 0) {
    const { data: signed } = await supabase.storage
      .from("pieces")
      .createSignedUrls(
        pieces.map((p) => p.storage_path),
        SIGNED_URL_TTL,
      );
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
    }
  }

  return {
    project,
    isOwner,
    pieces: pieces.map(({ comments, ...p }) => ({
      ...p,
      url: urls.get(p.storage_path) ?? null,
      commentCount: comments[0]?.count ?? 0,
    })),
    // Un cliente solo ve su propia invitación (RLS); la lista completa es para la agencia.
    clients: isOwner ? clientsRes.data : [],
  };
}

/** Una pieza con su proyecto, URL firmada y comentarios (antiguos primero). */
export async function getPiece(
  projectId: string,
  pieceId: string,
): Promise<PieceDetail | null> {
  if (!isUuid(projectId) || !isUuid(pieceId)) return null;

  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("pieces")
    .select("*, project:projects(id, name, owner_id), comments(*)")
    .eq("id", pieceId)
    .eq("project_id", projectId)
    .order("created_at", { referencedTable: "comments", ascending: true })
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar la pieza: ${error.message}`);
  if (!data || !data.project) return null; // no existe o RLS no te deja verla

  const { project, comments, ...piece } = data;
  const { data: signed } = await supabase.storage
    .from("pieces")
    .createSignedUrl(piece.storage_path, SIGNED_URL_TTL);

  return {
    project,
    piece: { ...piece, url: signed?.signedUrl ?? null },
    comments,
    viewer: { id: user.id, isOwner: project.owner_id === user.id },
  };
}
