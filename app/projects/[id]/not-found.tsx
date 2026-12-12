import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">Proyecto no disponible</h1>
      <p className="text-sm text-foreground/70">
        No existe o no tienes acceso. Si esperabas verlo, pide a la agencia que
        te invite con el email con el que has entrado.
      </p>
      <Link href="/" className="text-sm underline">
        Volver a mis proyectos
      </Link>
    </main>
  );
}
