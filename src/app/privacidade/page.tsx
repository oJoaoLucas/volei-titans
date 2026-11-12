import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { CONTACT_EMAIL } from "@/lib/contact";
import { SITE } from "@/lib/site/content";

export const viewport = { themeColor: "#0a0d19" };

export const metadata = {
  title: "Política de privacidade do Titans Araras",
  // endereço completo: o metadataBase do layout raiz é o da inscrição e mandaria a canonical para lá
  alternates: { canonical: `${SITE.url}/privacidade` },
};

// 2.0: entra o Ciclo de Avaliações 360° (triagem, anamnese, avaliação em quadra, fotos, área do atleta)
const VERSION = "2.0";
const UPDATED = "08/11/2026";

export default function PrivacidadePage() {
  return (
    <LegalPage
      title="Política de privacidade"
      intro="Que dados o Titans Araras guarda, para quê, quem vê e como você pode pedir para corrigir ou apagar."
      version={VERSION}
      updated={UPDATED}
    >
      <LegalSection title="Quem cuida dos seus dados">
        <p>
          A Associação Esportiva Titans Araras, por meio da sua comissão técnica, decide como os dados são usados e responde
          por eles, conforme a Lei Geral de Proteção de Dados (LGPD). Contato do responsável pelos dados:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-gold underline">
            {CONTACT_EMAIL}
          </a>.
        </p>
      </LegalSection>

      <LegalSection title="Que dados guardamos">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Na inscrição e na ficha: nome, data de nascimento, CPF, RG, endereço com CEP, telefone, e-mail, tamanho de uniforme e, se você quiser, profissão e foto. Cada atleta recebe um número de registro.</li>
          <li>Contato de emergência: nome, telefone e parentesco.</li>
          <li>Menores de 18 anos: nome, CPF, RG e telefone do pai, mãe ou responsável.</li>
          <li>Triagem de saúde (baseada no questionário PAR-Q+): as respostas às perguntas, o que você detalhar e o atestado médico, quando for pedido. Vale por 12 meses.</li>
          <li>Anamnese: perfil no esporte, rotina, lesões e cirurgias, dores atuais (onde, quanto e quando), sono, alimentação, hidratação, estresse, como você avalia o seu jogo, comportamento em quadra, objetivos e equipamentos que usa.</li>
          <li>Avaliação em quadra (a cada 3 a 4 meses): medidas do corpo (altura, peso, envergadura e alcance), testes físicos (saltos, agilidade, velocidade, prancha, flexibilidade), notas de cada fundamento e da parte tática, o parecer do professor e as suas metas.</li>
          <li>Fotos de postura (frente, perfil e costas) tiradas na avaliação, só se você autorizar o uso interno de imagem. Os vídeos dos fundamentos ficam numa pasta do Google Drive da comissão; o sistema guarda só o link.</li>
          <li>Seus aceites: qual termo, se aceitou ou não, a versão do texto, data e hora, quem aceitou, o endereço de internet (IP), o tipo de aparelho e a assinatura feita com o dedo.</li>
          <li>Área do atleta: o login (CPF) e a senha, que fica guardada de forma embaralhada e nem a comissão consegue ler.</li>
          <li>No dia a dia do time: turmas, presença nos treinos e mensalidades.</li>
          <li>Na aula experimental: nome, WhatsApp e turma de interesse.</li>
        </ul>
        <p className="mt-2">
          Saúde, dores, lesões, peso e fotos do corpo são dados sensíveis e têm cuidado redobrado.
        </p>
      </LegalSection>

      <LegalSection title="Para que usamos">
        <p>
          Para fazer seu cadastro, montar as turmas e chamadas, controlar mensalidades, falar com você pelo WhatsApp e,
          principalmente, saber como agir e quem chamar se você passar mal ou se machucar durante os treinos. A triagem e a
          anamnese servem para adaptar o treino e os testes ao seu corpo (por exemplo, não fazer um teste de salto se você está
          com dor no joelho). As avaliações e as fotos servem para acompanhar a sua evolução e combinar metas com você.
        </p>
      </LegalSection>

      <LegalSection title="Base legal">
        <p>
          Tratamos seus dados com o seu consentimento, dado ao aceitar os termos da ficha. Cada autorização é separada: dados
          de saúde, tratamento dos dados pessoais, uso interno de imagem (fotos e vídeos das avaliações) e uso de imagem na
          divulgação do time. Você pode aceitar uma e recusar outra; sem a autorização de uso interno, a comissão não registra
          fotos nem vídeos seus. No caso de menores, quem consente é o responsável legal.
        </p>
      </LegalSection>

      <LegalSection title="Quem vê seus dados">
        <p>
          A comissão técnica, com acesso protegido por senha. Você, na área do atleta, vê os seus dados, a sua presença e as
          avaliações que o professor liberar para você. Outros atletas não veem nada seu. Quando o resultado compara você com
          o time, aparece só a sua posição dentro do grupo, sem nome nem número de ninguém. Não vendemos nem compartilhamos
          seus dados para fins comerciais ou de publicidade, e fotos ou vídeos das avaliações não saem do sistema sem nova
          permissão sua.
        </p>
      </LegalSection>

      <LegalSection title="Onde ficam guardados">
        <p>
          Os dados ficam em serviços de infraestrutura que usamos para o sistema funcionar: o Supabase (banco de dados e
          armazenamento de fotos, atestados e assinaturas, sempre privados) e a Vercel (hospedagem do site). Os vídeos das
          avaliações ficam no Google Drive da comissão. Uma cópia de segurança do banco de dados é feita todo dia,
          criptografada, num servidor sob controle da comissão. Esses serviços tratam os dados apenas para nos prestar o serviço.
        </p>
      </LegalSection>

      <LegalSection title="Conteúdo de outros serviços no site">
        <p>
          A página inicial mostra um mapa do Google, carregado diretamente desse serviço. O Google pode registrar a sua
          visita de acordo com as políticas dele. O mapa usa carregamento adiado pelo navegador. Os links para Instagram,
          YouTube e WhatsApp abrem os respectivos serviços quando você escolhe acessá-los. As fotos da galeria do site são
          do time em treinos e jogos; se você aparece numa foto e quer que ela saia, fale com a gente.
        </p>
      </LegalSection>

      <LegalSection title="Segurança">
        <p>
          A comunicação com o site é criptografada (HTTPS), o acesso ao banco de dados é bloqueado para o público, fotos,
          atestados e assinaturas só abrem por links temporários, a área de gestão e a área do atleta exigem senha e o sistema
          registra quem abriu ou alterou dados importantes. Nenhum sistema é totalmente livre de riscos, mas cuidamos para
          reduzir esses riscos.
        </p>
      </LegalSection>

      <LegalSection title="Por quanto tempo">
        <p>
          Guardamos seus dados enquanto você fizer parte do time e forem necessários para as atividades, ou até você pedir
          para apagá-los, respeitando obrigações legais que possam exigir guardar algum registro por mais tempo. Os registros
          de aceite não são alterados depois de feitos: se você mudar de ideia, fica registrado um aceite novo.
        </p>
      </LegalSection>

      <LegalSection title="Seus direitos">
        <p>
          Você pode pedir à comissão técnica, a qualquer momento: confirmar se guardamos dados seus, receber uma cópia, corrigir
          o que estiver errado, apagar seus dados, tirar seu consentimento e saber com quem eles são compartilhados. Parte dos
          seus dados você mesmo corrige na área do atleta. Para o resto, escreva para{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-gold underline">
            {CONTACT_EMAIL}
          </a> ou fale com a comissão pelo WhatsApp usado no contato com o time.
        </p>
      </LegalSection>

      <LegalSection title="Mudanças">
        <p>
          Esta política pode ser atualizada. A versão em vigor e a data da última atualização aparecem no topo desta página.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
