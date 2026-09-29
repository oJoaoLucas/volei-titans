import { ReceivedScreen } from "@/components/inscricao/ReceivedScreen";

export const metadata = { title: "Inscrição recebida no Titans Araras" };

export default function InscricaoRecebidaPage() {
  return (
    <ReceivedScreen
      title="Inscrição recebida"
      message="A comissão técnica vai conferir os seus dados e confirmar o cadastro. Assim que aprovar, entramos em contato com você."
    />
  );
}
