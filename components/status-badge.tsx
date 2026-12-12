import type { PieceStatus } from "@/lib/data/projects";

export const STATUS_LABEL: Record<PieceStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  changes_requested: "Con cambios",
};

const STATUS_STYLE: Record<PieceStatus, string> = {
  pending: "bg-foreground/10 text-foreground/80",
  approved: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  changes_requested: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
};

export function StatusBadge({ status }: { status: PieceStatus }) {
  return (
    <span
      className={`inline-flex w-fit items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
