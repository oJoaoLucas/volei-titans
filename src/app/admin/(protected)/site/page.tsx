import Link from "next/link";
import { ArrowSquareOut, ImagesSquare } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";
import { GalleryUploader } from "@/components/admin/site/GalleryUploader";
import { GalleryAdminGrid } from "@/components/admin/site/GalleryAdminGrid";
import { InstagramManager } from "@/components/admin/site/InstagramManager";
import { listGalleryForAdmin } from "@/lib/data/gallery";
import { listInstagramPosts, MAX_INSTAGRAM_POSTS } from "@/lib/data/instagram";

export const metadata = { title: "Site | Titans Araras" };

const TABS = [
  { key: "galeria", label: "Galeria" },
  { key: "instagram", label: "Posts salvos" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default async function SitePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const tab: TabKey = params.aba === "instagram" ? "instagram" : "galeria";

  const [photos, posts] = await Promise.all([listGalleryForAdmin(), listInstagramPosts()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Site"
        description="Gerencie as fotos da galeria e os destaques da página inicial."
        actions={
          <Button variant="outline" asChild>
            <a href="/" target="_blank" rel="noreferrer">
              <ArrowSquareOut className="size-4" /> Ver o site
            </a>
          </Button>
        }
      />

      <nav className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1.5 md:flex md:w-fit" aria-label="Partes do site">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "galeria" ? "/admin/site" : `/admin/site?aba=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-5 font-semibold transition-colors",
              tab === t.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-xs font-bold", tab === t.key ? "bg-white/20" : "bg-background")}>
              {t.key === "galeria" ? photos.length : posts.length}
            </span>
          </Link>
        ))}
      </nav>

      {tab === "galeria" ? (
        <>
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
        </>
      ) : (
        <Panel title="Posts salvos do Instagram">
          <p className="mb-5 text-sm text-muted-foreground">Esses links estão guardados no painel. A página inicial agora mostra a seção Fale conosco e não exibe posts incorporados.</p>
          <InstagramManager posts={posts} max={MAX_INSTAGRAM_POSTS} />
        </Panel>
      )}
    </div>
  );
}
