"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { Camera, ProhibitInset, Trash } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { deleteAssessmentPhotoAction, uploadAssessmentPhotoAction } from "@/app/admin/(protected)/avaliacoes/actions";
import { PlumbPhoto } from "@/components/avaliacao/PlumbPhoto";

const KINDS = [
  { key: "frente", label: "Frente", how: "De frente, braços soltos, olhando para a frente." },
  { key: "perfil", label: "Perfil direito", how: "De lado, o lado direito virado para a câmera." },
  { key: "costas", label: "Costas", how: "De costas, braços soltos." },
  { key: "regua", label: "Toque na régua (opcional)", how: "Foto da marca do salto na régua da parede." },
] as const;

/**
 * Etapa "Fotos" do modo quadra. Usa a câmera do próprio celular (o site não abre a câmera sozinho) e reduz a
 * foto para ~300 KB antes de subir. Precisa de internet: sem sinal, tire as fotos depois.
 */
export function PhotoStep({ assessmentId, photos, allowed }: { assessmentId: string; photos: Record<string, string>; allowed: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  if (!allowed) {
    return (
      <p className="flex items-start gap-2 rounded-2xl bg-destructive/10 p-3.5 text-sm font-semibold text-destructive">
        <ProhibitInset className="mt-0.5 size-5 shrink-0" weight="fill" />
        Este atleta não autorizou fotos de avaliação (termo de uso interno da ficha). Sem a autorização, a comissão não registra fotos dele.
      </p>
    );
  }

  async function onFile(kind: string, file: File | undefined) {
    if (!file) return;
    if (!navigator.onLine) return toast.error("Sem sinal agora. Tire as fotos quando a internet voltar.");
    setBusy(kind);
    try {
      const small = await imageCompression(file, { maxSizeMB: 0.4, maxWidthOrHeight: 1600, useWebWorker: true, fileType: "image/jpeg" });
      const fd = new FormData();
      fd.append("foto", new File([small], "foto.jpg", { type: "image/jpeg" }));
      const r = await uploadAssessmentPhotoAction(assessmentId, kind, fd);
      if (!r.ok) toast.error(r.error ?? "Não deu pra enviar a foto.");
      else start(() => router.refresh());
    } catch {
      toast.error("Não deu pra preparar a foto. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="rounded-2xl border border-border bg-card p-3.5 text-sm text-muted-foreground">
        <p className="font-bold text-foreground">Para repetir igual nas próximas avaliações</p>
        <p>Celular na vertical, na altura do quadril, a uns 3 m. Parede clara, boa luz, mesmo ponto marcado com fita no chão. Roupa de treino justa, descalço, corpo inteiro no quadro.</p>
      </div>
      {KINDS.map((k) => {
        const url = photos[k.key];
        const inputId = `foto-${k.key}`;
        return (
          <div key={k.key} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3.5">
            <div>
              <p className="font-bold">{k.label}</p>
              <p className="text-xs text-muted-foreground">{k.how}</p>
            </div>
            {url && <PlumbPhoto src={url} alt={`Foto ${k.label}`} lines={k.key !== "regua"} className="mx-auto w-full max-w-60" />}
            <div className="flex gap-2">
              <label htmlFor={inputId}
                className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground aria-disabled:opacity-50"
                aria-disabled={busy !== null}>
                <Camera className="size-5" /> {busy === k.key ? "Enviando..." : url ? "Tirar de novo" : "Tirar foto"}
              </label>
              <input id={inputId} type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy !== null}
                onChange={(e) => { onFile(k.key, e.target.files?.[0]); e.target.value = ""; }} />
              {url && (
                <button type="button" aria-label={`Apagar foto ${k.label}`} className="flex h-10 w-12 items-center justify-center rounded-full border border-input text-muted-foreground"
                  onClick={() => start(async () => { await deleteAssessmentPhotoAction(assessmentId, k.key); router.refresh(); })}>
                  <Trash className="size-5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
