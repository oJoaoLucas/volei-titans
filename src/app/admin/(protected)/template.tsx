/** Entrada suave a cada troca de página do painel (só opacidade e 6px de deslocamento, ~180ms). */
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
