import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export const metadata = { title: "Inscrição recebida — Titans Araras" };

export default function InscricaoRecebidaPage() {
  return (
    <div className="dark flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
      <Logo size={80} />
      <CheckCircle2 className="size-16 text-success" />
      <h1 className="text-2xl">Inscrição recebida!</h1>
      <p className="max-w-sm text-lg text-muted-foreground">
        Aguarde a confirmação da comissão. Assim que aprovarmos seu cadastro, entraremos em contato.
      </p>
    </div>
  );
}
