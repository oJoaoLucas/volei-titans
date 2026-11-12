import type { Metadata, Viewport } from "next";

// área pessoal: nunca aparece em buscador
export const metadata: Metadata = {
  title: { default: "Minha área | Titans Araras", template: "%s | Titans Araras" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0a0d19" };

/** Casca da área do atleta: o mesmo fundo escuro da inscrição, pensada para o navegador do celular. */
export default function AtletaLayout({ children }: { children: React.ReactNode }) {
  return <div className="public-shell dark min-h-dvh bg-background text-foreground">{children}</div>;
}
