import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { NewProjectForm } from "./new-project-form";

export const metadata = { title: "Nuevo proyecto · Portal de aprobación" };

export default function NewProjectPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-6">
      <AppHeader />
      <div className="flex max-w-md flex-col gap-4">
        <Link href="/" className="text-sm text-foreground/60 hover:text-foreground">
          ← Volver
        </Link>
        <h1 className="text-2xl font-semibold">Nuevo proyecto</h1>
        <p className="text-sm text-foreground/70">
          Un proyecto agrupa las piezas de una campaña o cliente. Después podrás
          subir piezas e invitar al cliente por email.
        </p>
        <NewProjectForm />
      </div>
    </main>
  );
}
