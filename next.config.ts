import type { NextConfig } from "next";

const supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co").hostname;

// Cabeçalhos de segurança em todas as respostas (site, inscrição e painel):
// - nosniff: o navegador não "adivinha" o tipo de um arquivo e não roda o que não é script
// - frame-ancestors / X-Frame-Options: nenhum outro site consegue abrir o painel dentro de uma moldura
// - Referrer-Policy: links para fora não levam o endereço completo da página
// - Permissions-Policy: o site não usa câmera ao vivo, microfone nem localização
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    // fotos já chegam comprimidas (~200KB), mas damos folga caso a compressão do navegador falhe
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    // só as fotos públicas do site (bucket site-gallery); as fotos dos atletas continuam com URL assinada
    remotePatterns: [
      { protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/site-gallery/**" },
    ],
    qualities: [70, 75, 85],
  },
};

export default nextConfig;
