"use client";

import dynamic from "next/dynamic";

/** O modo quadra só existe no navegador: ele lê o rascunho guardado no celular logo ao abrir. */
export const CourtModeClient = dynamic(() => import("./CourtMode").then((m) => m.CourtMode), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-muted-foreground">Abrindo o modo quadra...</p>,
});
