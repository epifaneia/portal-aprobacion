import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar · Portal de aprobación" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold">Portal de aprobación</h1>
          <p className="mt-1 text-sm text-foreground/70">
            Entra con tu email. Te enviaremos un enlace, sin contraseñas.
          </p>
        </div>
        <Suspense>
          <LinkError searchParams={searchParams} />
        </Suspense>
        <LoginForm />
      </div>
    </main>
  );
}

async function LinkError({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { error } = await searchParams;
  if (error !== "link") return null;
  return (
    <p role="alert" className="text-sm text-red-600 dark:text-red-400">
      El enlace no es válido o ha caducado. Pide uno nuevo.
    </p>
  );
}
