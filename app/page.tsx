import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "./actions";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Portal de aprobación</h1>
        <Suspense
          fallback={<div className="h-5 w-40 animate-pulse rounded bg-foreground/10" />}
        >
          <Account />
        </Suspense>
      </header>

      <section className="rounded-xl border border-dashed border-foreground/20 p-8 text-center text-sm text-foreground/70">
        Aquí irán <strong>tus proyectos</strong> y los{" "}
        <strong>compartidos contigo</strong> (bloque 2 del plan).
      </section>
    </main>
  );
}

async function Account() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-foreground/70">{user.email}</span>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-lg border border-foreground/20 px-3 py-1 hover:bg-foreground/5"
        >
          Salir
        </button>
      </form>
    </div>
  );
}
