import type { NextConfig } from "next";

const supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co").hostname;

const nextConfig: NextConfig = {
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
