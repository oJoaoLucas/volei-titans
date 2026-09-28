import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // fotos já chegam comprimidas (~200KB), mas damos folga caso a compressão do navegador falhe
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
