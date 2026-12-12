import type { FormState } from "@/lib/actions/projects";

export function FormMessage({ state }: { state: FormState }) {
  if (state.status === "idle") return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={
        state.status === "error"
          ? "text-sm text-red-600 dark:text-red-400"
          : "text-sm text-emerald-700 dark:text-emerald-400"
      }
    >
      {state.message}
    </p>
  );
}
