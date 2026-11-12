import { CertificateForm } from "@/components/atleta/CertificateForm";

export const metadata = { title: "Enviar atestado" };

export default function AtestadoPage() {
  return (
    <main className="flex flex-col gap-3">
      <div className="pb-1">
        <h1 className="text-2xl">Enviar atestado</h1>
        <p className="text-sm text-muted-foreground">Foto ou PDF do atestado liberando a prática de vôlei. Só a comissão técnica vê.</p>
      </div>
      <section className="rounded-2xl border border-border bg-card px-4 py-4">
        <CertificateForm />
      </section>
    </main>
  );
}
