import { ReceivedScreen } from "@/components/inscricao/ReceivedScreen";

export const viewport = { themeColor: "#001854" };

export const metadata = { title: "Inscrição recebida no Titans Araras", robots: { index: false, follow: false } };

export default function InscricaoRecebidaPage() {
  return (
    <ReceivedScreen
      title="Inscrição recebida!"
      message="Seus dados foram enviados com sucesso. A comissão do Titans vai conferir o cadastro e pode entrar em contato pelo WhatsApp."
    />
  );
}
