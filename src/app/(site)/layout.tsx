import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WhatsFloat } from "@/components/site/WhatsFloat";
import { SITE } from "@/lib/site/content";
import { SITE_DESCRIPTION } from "@/lib/site/metadata";

// As imagens de compartilhamento vêm de opengraph-image.tsx e twitter-image.tsx desta pasta.
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Vôlei Titans Araras | Vôlei para adultos em Araras/SP",
    template: "%s | Vôlei Titans Araras",
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    siteName: SITE.name,
    type: "website",
    locale: "pt_BR",
  },
  twitter: { card: "summary_large_image" },
  // o manifest do app é o do painel (start_url /admin): o site público não o oferece para instalar
  manifest: null,
  // código de verificação do Search Console (opcional; pela propriedade de domínio via DNS não precisa)
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};

export const viewport: Viewport = { themeColor: "#0a0d19" };

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-shell flex min-h-dvh flex-col bg-[#0a0d19] text-white">
      {/* primeiro item da ordem de foco: quem navega por teclado pula o menu e vai direto ao conteúdo */}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-[#0a0d19]"
      >
        Pular para o conteúdo
      </a>
      {children}
      <SiteFooter />
      <WhatsFloat />
    </div>
  );
}
