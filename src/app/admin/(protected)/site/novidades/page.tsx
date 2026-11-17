import { ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { NewNewsButton } from "@/components/admin/site/NewsDialog";
import { NewsManager } from "@/components/admin/site/NewsManager";
import { listGalleryForAdmin } from "@/lib/data/gallery";
import { listNewsForAdmin } from "@/lib/data/news";

export const metadata = { title: "Novidades | Titans Araras" };

export default async function NovidadesPage() {
  // A tabela site_news só existe depois da migration 0029: sem ela, avisa em vez de quebrar a página.
  const [newsResult, photos] = await Promise.all([
    listNewsForAdmin().then(
      (news) => ({ ok: true as const, news }),
      () => ({ ok: false as const })
    ),
    listGalleryForAdmin().catch(() => []),
  ]);
  const choices = photos.map((p) => ({ id: p.id, url: p.url, caption: p.caption }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Novidades"
        description="Notícias que aparecem no site: jogos, eventos, turmas novas."
        actions={
          <>
            <Button variant="outline" asChild>
              <a href="/novidades" target="_blank" rel="noreferrer">
                <ArrowSquareOut className="size-4" /> Ver no site
              </a>
            </Button>
            {newsResult.ok && <NewNewsButton photos={choices} />}
          </>
        }
      />
      {newsResult.ok ? (
        <Panel title="Notícias">
          <NewsManager news={newsResult.news} photos={choices} />
        </Panel>
      ) : (
        <Panel title="Notícias">
          <p>A tabela de notícias ainda não foi criada no banco (migration 0029).</p>
        </Panel>
      )}
    </div>
  );
}
