import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Poppins } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Tipografia alinhada com Jura e Moedin.IA: título condensado forte + corpo Poppins
const bebas = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: "400",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://inscricao.voleititansararas.com.br"),
  title: "Titans Araras",
  description: "Sistema de gestão da Associação Esportiva Titans Araras",
  manifest: "/manifest.webmanifest",
  appleWebApp: { title: "Titans Araras", capable: true },
  icons: {
    // quadrados e em múltiplos de 48px: é o que o Google exige para mostrar o ícone na busca
    icon: [
      { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#001854",
  width: "device-width",
  initialScale: 1,
  // sem maximumScale: quem enxerga mal precisa poder ampliar a tela com os dedos
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${bebas.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        {/* embaixo para nunca cobrir o menu do topo */}
        <Toaster richColors position="bottom-center" duration={3500} />
      </body>
    </html>
  );
}
