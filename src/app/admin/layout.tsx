import type { Metadata } from "next";

// O painel nunca entra em buscador: o robots.txt sozinho só pede para não rastrear, uma URL
// conhecida ainda poderia aparecer. Aqui vai o noindex de verdade (vale para o login também).
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
