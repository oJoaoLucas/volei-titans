import { ReceivedScreen } from "@/components/inscricao/ReceivedScreen";

export const metadata = { title: "Pedido de aula experimental recebido" };

export default function ExperimentalRecebidaPage() {
  return (
    <ReceivedScreen
      title="Pedido recebido"
      message="A equipe do Titans Araras vai entrar em contato com você pelo WhatsApp para combinar a sua aula experimental."
    />
  );
}
