"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import imageCompression from "browser-image-compression";
import { Camera, CircleNotch, X } from "@phosphor-icons/react/dist/ssr";
import { Label } from "@/components/ui/label";
import { initials } from "@/lib/utils/format";

export function PhotoField({
  name = "photo",
  athleteName,
  initialPreviewUrl,
  onFileChange,
}: {
  name?: string;
  athleteName: string;
  initialPreviewUrl?: string | null;
  onFileChange?: Dispatch<SetStateAction<File | null>>;
}) {
  const [preview, setPreview] = useState<string | null>(initialPreviewUrl ?? null);
  const [compressing, setCompressing] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await imageCompression(file, {
        maxWidthOrHeight: 800,
        maxSizeMB: 0.2,
        fileType: "image/webp",
        initialQuality: 0.8,
      });
      const namedFile = new File([compressed], "foto.webp", { type: "image/webp" });
      onFileChange?.(namedFile);
      setPreview(URL.createObjectURL(namedFile));
    } catch {
      onFileChange?.(file);
      setPreview(URL.createObjectURL(file));
    } finally {
      setCompressing(false);
    }
  }

  function handleRemove() {
    setPreview(null);
    onFileChange?.(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>Foto (opcional)</Label>
      <div className="flex items-center gap-4">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xl font-bold text-muted-foreground">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Prévia da foto" className="size-full object-cover" />
          ) : (
            initials(athleteName || "?")
          )}
          {compressing && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <CircleNotch className="size-6 animate-spin text-white" />
            </div>
          )}
        </div>
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-pill border border-input px-4 text-base font-bold">
          <Camera className="size-5" />
          {preview ? "Trocar foto" : "Escolher foto"}
          <input
            type="file"
            name={name}
            accept="image/*"
            className="sr-only"
            onChange={handleChange}
          />
        </label>
        {preview && (
          <button
            type="button"
            onClick={handleRemove}
            className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            aria-label="Remover foto"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}
