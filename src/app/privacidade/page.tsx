import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { CONTACT_EMAIL } from "@/lib/contact";
import { SITE } from "@/lib/site/content";

export const viewport = { themeColor: "#0a0d19" };

export const metadata = {
  title: "Política de privacidade do Titans Araras",
  // endereço completo: o metadataBase do layout raiz é o da inscrição e mandaria a canonical para lá
  alternates: { canonical: `${SITE.url}/privacidade` },
};

export default function PrivacidadePage() {
  return (
    <LegalPage
      title="Política de privacidade"
      intro="Que dados o Titans Araras guarda, para quê, quem vê e como você pode pedir para corrigir ou apagar."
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
          <li>Na inscrição: nome, data de nascimento, CPF, telefone, e-mail, tamanho de uniforme e, se você quiser, profissão e foto.</li>
          <li>Contato de emergência: nome, telefone e parentesco.</li>
          <li>Saúde: se toma medicamento contínuo, se tem alergia a remédio e se tem alguma doença, com o que você descrever.</li>
          <li>Menores de 18 anos: nome, CPF, RG e telefone do pai, mãe ou responsável.</li>
          <li>No dia a dia do time: turmas, presença nos treinos e mensalidades.</li>
          <li>Ficha técnica: posição em quadra, as avaliações da comissão (notas de 0 a 10 por fundamento e observações sobre o seu jogo) e medidas físicas (peso, altura, percentual de gordura, cintura e alcance no salto). Peso e gordura são dados de saúde e têm o mesmo cuidado dos outros.</li>
          <li>Na aula experimental: nome, WhatsApp e turma de interesse.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Para que usamos">
        <p>
          Para fazer seu cadastro, montar as turmas e chamadas, controlar mensalidades, acompanhar sua evolução técnica, falar com você pelo WhatsApp e,
          principalmente, saber como agir e quem chamar se você passar mal ou se machucar durante os treinos.
        </p>
      </LegalSection>

      <LegalSection title="Base legal">
        <p>
          Tratamos seus dados com o seu consentimento, dado ao marcar as autorizações da ficha. Os dados de saúde são dados
          sensíveis e também dependem desse consentimento específico. No caso de menores, quem consente é o responsável legal.
        </p>
      </LegalSection>

      <LegalSection title="Quem vê seus dados">
        <p>
          Só a comissão técnica, com acesso protegido por senha. Outros atletas não veem seus dados. Não vendemos nem
          compartilhamos seus dados para fins comerciais ou de publicidade.
        </p>
      </LegalSection>

      <LegalSection title="Onde ficam guardados">
        <p>
          Os dados ficam em serviços de infraestrutura que usamos para o site funcionar: o Supabase (banco de dados e
          armazenamento das fotos, que ficam privadas) e a Vercel (hospedagem do site). Eles tratam os dados apenas para
          nos prestar esse serviço.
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
          A comunicação com o site é criptografada (HTTPS), o acesso ao banco de dados é bloqueado para o público, as fotos só
          abrem por links temporários e a área de gestão exige senha. Nenhum sistema é totalmente livre de riscos, mas
          cuidamos para reduzir esses riscos.
        </p>
      </LegalSection>

      <LegalSection title="Por quanto tempo">
        <p>
          Guardamos seus dados enquanto forem necessários para as atividades do time, ou até você pedir para apagá-los,
          respeitando obrigações legais que possam exigir guardar algum registro por mais tempo.
        </p>
      </LegalSection>

      <LegalSection title="Seus direitos">
        <p>
          Você pode pedir à comissão técnica, a qualquer momento: confirmar se guardamos dados seus, ver uma cópia, corrigir o
          que estiver errado, apagar seus dados, tirar seu consentimento e saber com quem eles são compartilhados. Para isso,
          escreva para <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-gold underline">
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
