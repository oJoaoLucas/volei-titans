import Link from "next/link";
import { ArrowSquareOut, ImagesSquare, Newspaper } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";
import { GalleryUploader } from "@/components/admin/site/GalleryUploader";
import { GalleryAdminGrid } from "@/components/admin/site/GalleryAdminGrid";
import { listGalleryForAdmin } from "@/lib/data/gallery";

export const metadata = { title: "Site | Titans Araras" };

// A aba "Posts salvos" (links do Instagram) saiu em 18/10/2026: a página inicial não mostra posts
// desde a troca pelo "Fale com o Titans". A tabela instagram_posts sai na migration 0016.
export default async function SitePage() {
  const photos = await listGalleryForAdmin();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Site"
        description="Gerencie as fotos da galeria e os destaques da página inicial."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/admin/site/novidades">
                <Newspaper className="size-4" /> Novidades
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <a href="/" target="_blank" rel="noreferrer">
                <ArrowSquareOut className="size-4" /> Ver o site
              </a>
            </Button>
          </>
        }
      />
      <Panel title="Enviar fotos">
        <GalleryUploader />
      </Panel>
      <Panel title="Fotos no site">
        {photos.length === 0 ? (
          <EmptyState
            icon={ImagesSquare}
            title="Nenhuma foto ainda"
            description="As fotos enviadas aqui aparecem na galeria do site. Marque as melhores com a estrela para irem para a página inicial."
          />
        ) : (
          <div className="flex flex-col gap-4">
            <GalleryAdminGrid photos={photos} />
          </div>
        )}
      </Panel>
    </div>
  );
}
