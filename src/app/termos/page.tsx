import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { TERMO_PARAGRAFOS, TERMO_TITULO } from "@/lib/terms";
import { CONTACT_EMAIL } from "@/lib/contact";
import { SITE } from "@/lib/site/content";

export const viewport = { themeColor: "#0a0d19" };

export const metadata = {
  title: "Termos de uso do Titans Araras",
  // endereço completo: o metadataBase do layout raiz é o da inscrição e mandaria a canonical para lá
  alternates: { canonical: `${SITE.url}/termos` },
};

export default function TermosPage() {
  return (
    <LegalPage
      title="Termos de uso"
      intro="Regras para usar a inscrição e o cadastro do Titans Araras, mais o termo de responsabilidade da prática esportiva."
    >
      <LegalSection title="Quem somos">
        <p>
          O Titans Araras é um time de vôlei da Associação Esportiva Titans Araras. Este site serve para pedir aula
          experimental, fazer a inscrição de atletas e para a comissão técnica organizar treinos, presença e mensalidades.
        </p>
      </LegalSection>

      <LegalSection title="Inscrição e cadastro">
        <p>
          Ao preencher a ficha, você declara que os dados informados são verdadeiros e se compromete a avisar a comissão
          técnica se algo mudar. A inscrição só vale depois de aprovada pela comissão técnica, que pode recusá-la.
        </p>
        <p>
          Maiores de 18 anos declaram a própria maioridade. Para menores de 18 anos, os dados do pai, mãe ou responsável legal
          são obrigatórios, e é o responsável quem concorda com estes termos e dá as autorizações.
        </p>
      </LegalSection>

      <LegalSection title="Aula experimental">
        <p>
          O pedido de aula experimental guarda só seu nome, WhatsApp e a turma de interesse. Ele não é uma inscrição: a equipe
          entra em contato pelo WhatsApp para combinar o dia, e você só entra no time se fizer a inscrição depois.
        </p>
      </LegalSection>

      <LegalSection title="Uso do site">
        <p>
          A área de gestão é restrita à comissão técnica. Não é permitido tentar acessá-la sem autorização, enviar dados falsos
          ou de outra pessoa sem permissão, nem usar o site de forma que atrapalhe seu funcionamento.
        </p>
      </LegalSection>

      <LegalSection title={TERMO_TITULO}>
        {TERMO_PARAGRAFOS.map((paragraph, i) => (
          <p key={i}>
            <span className="font-semibold text-foreground">{i + 1}.</span> {paragraph}
          </p>
        ))}
      </LegalSection>

      <LegalSection title="Seus dados">
        <p>
          Como tratamos seus dados pessoais, inclusive os de saúde, está explicado na{" "}
          <a href="/privacidade" className="font-semibold text-gold underline">
            Política de privacidade
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Contato">
        <p>
          Dúvidas sobre estes termos ou sobre o time: <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-gold underline">
            {CONTACT_EMAIL}
          </a>.
        </p>
      </LegalSection>

      <LegalSection title="Mudanças">
        <p>
          Estes termos podem ser atualizados. A versão em vigor e a data da última atualização aparecem no topo desta página.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
