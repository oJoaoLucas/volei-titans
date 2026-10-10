import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { GalleryPageContent } from "@/components/site/GalleryPageContent";
import { listPublicGallery } from "@/lib/data/gallery";
import { GALLERY_COLLECTIONS } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";
import { GALLERY_TAGS, type GalleryTag } from "@/lib/types";

export const revalidate = 300;

type Props = { params: Promise<{ tag: string }> };

// o título e a página leem as mesmas fotos: uma consulta só por requisição
const photosOf = cache((tag: GalleryTag) => listPublicGallery({ tag }));

// as 4 coleções são conhecidas: viram páginas estáticas que revalidam sozinhas
export function generateStaticParams() {
  return GALLERY_TAGS.map((tag) => ({ tag }));
}

async function getTag(params: Props["params"]) {
  const { tag: value } = await params;
  const tag = GALLERY_TAGS.find((item) => item === value);
  if (!tag) notFound();
  return tag;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await getTag(params);
  const collection = GALLERY_COLLECTIONS[tag];
  const photos = await photosOf(tag);
  return pageMetadata({
    title: `${collection.label} | Galeria`,
    description: collection.description,
    path: `/galeria/${tag}`,
    // coleção ainda sem foto publicada mostra só o aviso de vazio: não vale indexar
    noindex: photos.length === 0,
  });
}

export default async function CollectionPage({ params }: Props) {
  const tag = await getTag(params);
  const photos = await photosOf(tag);
  return <GalleryPageContent photos={photos} tag={tag} />;
}
