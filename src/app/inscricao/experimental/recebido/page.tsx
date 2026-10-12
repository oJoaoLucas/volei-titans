import { ReceivedScreen } from "@/components/inscricao/ReceivedScreen";

export const viewport = { themeColor: "#001854" };

export const metadata = { title: "Pedido de aula experimental recebido", robots: { index: false, follow: false } };

export default function ExperimentalRecebidaPage() {
  return (
    <ReceivedScreen
      kind="experimental"
      title="Solicitação recebida!"
      message="Recebemos seus dados para a aula experimental. A equipe do Titans entrará em contato pelo WhatsApp para passar as próximas informações."
    />
  );
}
