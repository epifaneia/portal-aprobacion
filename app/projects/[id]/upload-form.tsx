"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { FormMessage } from "@/components/form-message";
import { createPiece, type FormState } from "@/lib/actions/projects";
import { createClient } from "@/lib/supabase/client";
import { titleFromFileName } from "@/lib/piece-title";

// Debe coincidir con allowed_mime_types y file_size_limit del bucket "pieces".
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * El archivo va directo del navegador a Supabase Storage (la política de
 * Storage solo deja subir a la agencia del proyecto). Después, una Server
 * Action registra la pieza en la base de datos.
 */
export function UploadForm({ projectId }: { projectId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    const typedTitle = String(formData.get("title") ?? "").trim();

    if (!(file instanceof File) || file.size === 0) {
      setState({ status: "error", message: "Elige una imagen." });
      return;
    }
    const ext = EXTENSIONS[file.type];
    if (!ext) {
      setState({ status: "error", message: "Formato no admitido: usa PNG, JPG, WebP o GIF." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setState({ status: "error", message: "La imagen pasa de 10 MB." });
      return;
    }

    const title = typedTitle || titleFromFileName(file.name);
    const path = `${projectId}/${crypto.randomUUID()}.${ext}`;

    startTransition(async () => {
      const supabase = createClient();
      const bucket = supabase.storage.from("pieces");

      const { error: uploadError } = await bucket.upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) {
        setState({ status: "error", message: "No se pudo subir la imagen." });
        return;
      }

      const result = await createPiece(projectId, { title, storagePath: path });
      if (result.status === "error") {
        await bucket.remove([path]); // no dejar archivos huérfanos
      } else {
        formRef.current?.reset();
      }
      setState(result);
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-foreground/10 p-4"
    >
      <h2 className="font-semibold">Subir pieza</h2>
      <input
        name="file"
        type="file"
        accept={Object.keys(EXTENSIONS).join(",")}
        required
        className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-foreground/10 file:px-3 file:py-1.5 file:text-sm"
      />
      <input
        name="title"
        maxLength={200}
        placeholder="Título (opcional: se usa el nombre del archivo)"
        className="rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/40"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity disabled:opacity-60"
      >
        {pending ? "Subiendo…" : "Subir"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
