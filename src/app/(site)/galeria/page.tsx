import type { Metadata } from "next";
import { GalleryPageContent } from "@/components/site/GalleryPageContent";
import { listPublicGallery } from "@/lib/data/gallery";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Galeria de fotos",
  description: "Fotos dos treinos, jogos e campeonatos do Vôlei Titans Araras, no feminino e no masculino.",
  path: "/galeria",
});

export const revalidate = 300;

// Sem ler searchParams: assim a página é estática e revalida a cada 5 min. O antigo `?f=` é
// redirecionado para /galeria/<etiqueta> no proxy.
export default async function GaleriaPage() {
  const photos = await listPublicGallery();
  return <GalleryPageContent photos={photos} />;
}
