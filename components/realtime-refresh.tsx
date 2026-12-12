"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Escucha cambios de Supabase Realtime y vuelve a pedir los datos del servidor
 * (router.refresh), así la vista se actualiza sin recargar y sin duplicar la
 * lógica de lectura en el cliente. Realtime aplica RLS: solo llegan eventos de
 * filas que este usuario puede ver.
 */
export function RealtimeRefresh({
  projectId,
  pieceId,
}: {
  projectId: string;
  pieceId?: string;
}) {
  const router = useRouter();
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refreshSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 200); // agrupa ráfagas
    };

    const channel = supabase
      .channel(`project:${projectId}:${pieceId ?? "all"}`, {
        config: { postgres_changes_options: { wait: true } },
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pieces", filter: `project_id=eq.${projectId}` },
        refreshSoon,
      );
    if (pieceId) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `piece_id=eq.${pieceId}` },
        refreshSoon,
      );
    }
    channel.subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [projectId, pieceId, router]);

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs text-foreground/60"
      title={live ? "Los cambios aparecen sin recargar" : "Conectando con Realtime…"}
    >
      <span
        className={`size-2 rounded-full ${live ? "bg-emerald-500" : "bg-foreground/30"}`}
      />
      {live ? "En directo" : "Conectando…"}
    </span>
  );
}
