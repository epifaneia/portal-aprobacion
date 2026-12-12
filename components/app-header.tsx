import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";

export function AppHeader() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-foreground/10 pb-4">
      <Link href="/" className="text-lg font-semibold">
        Portal de aprobación
      </Link>
      <Suspense
        fallback={<div className="h-5 w-40 animate-pulse rounded bg-foreground/10" />}
      >
        <Account />
      </Suspense>
    </header>
  );
}

async function Account() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="hidden text-foreground/70 sm:inline">{user.email}</span>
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
