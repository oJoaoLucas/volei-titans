import { CalendarBlank, CaretDown, CheckCircle, LockKey } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { SignupChooser } from "@/components/inscricao/SignupChooser";
import { LiveRefresh } from "@/components/realtime/LiveRefresh";
import { listCategories } from "@/lib/data/categories";
import { CONTACT_EMAIL } from "@/lib/contact";
import type { Category } from "@/lib/types";
import { publicSignupAction, publicTrialAction } from "./actions";

export const viewport = { themeColor: "#0a0d19" };

// a ficha é para quem já veio da landing: não indexa (evita variações ?tipo= e ?turma= no Google)
export const metadata = {
  robots: { index: false, follow: true },
  title: "Inscrição no Titans Araras",
  description: "Preencha a ficha e entre para o time de vôlei Titans Araras. A comissão técnica confirma o seu cadastro.",
  openGraph: {
    title: "Inscrição no Titans Araras",
    description: "Faça sua inscrição ou peça uma aula experimental no time de vôlei Titans Araras.",
    siteName: "Titans Araras",
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Titans Araras" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Inscrição no Titans Araras",
    images: ["/opengraph-image.jpg"],
  },
};

// as turmas mudam no banco, então a página não pode ser fixada no build
export const dynamic = "force-dynamic";

function TurmasList({ categories }: { categories: Category[] }) {
  return (
    <ul className="divide-y divide-border">
      {categories.map((c, i) => (
        <li key={c.id} className="stagger-item py-2.5 font-semibold lg:py-2" style={{ "--i": i } as React.CSSProperties}>
          {c.name}
        </li>
      ))}
    </ul>
  );
}

const FAQ = [
  {
    q: "Como funciona a aula experimental?",
    a: "Você deixa seu nome e WhatsApp e a equipe entra em contato para combinar o dia e a turma.",
  },
  {
    q: "Posso entrar em mais de uma turma?",
    a: "Pode. Na ficha, marque todas as turmas em que você quer treinar.",
  },
  {
    q: "Pra que vocês pedem CPF e dados de saúde?",
    a: "Para o cadastro do atleta e para a comissão saber como agir numa emergência. Só a comissão técnica vê esses dados, e você autoriza o uso na própria ficha.",
  },
  {
    q: "Errei alguma informação, e agora?",
    a: "Sem problema. Avise a comissão técnica que ela corrige o seu cadastro.",
  },
];

export default async function InscricaoPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  // a Comissão Técnica aparece só no formulário de inscrição; fica fora da lista e da aula experimental
  const allCategories = await listCategories({ onlyActive: true });
  const categories = allCategories.filter((c) => !/comiss/i.test(c.name));
  const initialMode = params.tipo === "experimental" ? "experimental" : "inscricao";
  // a landing manda ?turma=<id> quando a pessoa escolhe a turma antes; só vale id de turma que existe
  const trialDefaultIds = categories.some((c) => c.id === params.turma) ? [params.turma as string] : [];

  return (
    <div className="public-shell dark min-h-dvh bg-background text-foreground">
      <LiveRefresh topic="public-changes" />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-4 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-12">
        {/* Apresentação: no celular é uma faixa enxuta; no computador fica fixa ao lado da ficha */}
        <aside className="flex flex-col gap-8 lg:sticky lg:top-12 lg:self-start">
          <section className="relative overflow-hidden rounded-3xl bg-header px-5 py-5 text-header-foreground animate-in fade-in slide-in-from-bottom-2 duration-700 motion-reduce:animate-none lg:px-5 lg:py-5">
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/50 blur-3xl" />
            {/* linhas de quadra, bem discretas */}
            <div className="pointer-events-none absolute inset-y-0 right-6 hidden w-px bg-header-foreground/10 sm:block" />
            <div className="pointer-events-none absolute inset-x-0 bottom-4 h-px bg-header-foreground/10" />
            <div className="relative flex items-center gap-4">
              <Logo size={132} className="h-auto w-[72px] drop-shadow-xl" />
              <div>
                <h1 className="text-3xl leading-[0.92] lg:text-4xl">
                  Entre pro time
                </h1>
                <p className="mt-1 text-sm font-semibold text-header-foreground/75">Inscrição Titans Araras</p>
              </div>
            </div>
          </section>

          {categories.length > 0 && (
            <section className="hidden lg:block">
              <h2 className="flex items-center gap-2 text-2xl">
                <CalendarBlank className="size-7 text-gold" weight="fill" /> Turmas
              </h2>
              <div className="mt-2">
                <TurmasList categories={categories} />
              </div>
            </section>
          )}
        </aside>

        {/* Ficha */}
        <main id="ficha" className="scroll-mt-6 min-w-0">
          <SignupChooser
            categories={allCategories}
            trialCategories={categories}
            trialDefaultIds={trialDefaultIds}
            initialMode={initialMode}
            signupAction={publicSignupAction}
            trialAction={publicTrialAction}
          />

          <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
            <LockKey className="mt-0.5 size-4 shrink-0" weight="fill" />
            <span>
              Seus dados ficam guardados com a comissão técnica e não aparecem para outros atletas. Veja os{" "}
              <a href="/termos" className="font-semibold text-foreground underline">
                Termos de uso
              </a>{" "}
              e a{" "}
              <a href="/privacidade" className="font-semibold text-foreground underline">
                Política de privacidade
              </a>
              . Dúvidas:{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-foreground underline">
                {CONTACT_EMAIL}
              </a>
              .
            </span>
          </p>

          {/* no celular as turmas ficam recolhidas aqui embaixo (os nomes já aparecem no formulário) */}
          {categories.length > 0 && (
            <details className="group mt-10 border-y border-border lg:hidden">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <CalendarBlank className="size-6 text-gold" weight="fill" /> Turmas
                </span>
                <CaretDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="pb-2">
                <TurmasList categories={categories} />
              </div>
            </details>
          )}

          <section className="mt-10 lg:mt-12">
            <h2 className="text-xl md:text-2xl">Dúvidas</h2>
            <div className="mt-2 divide-y divide-border">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <CheckCircle className="size-6 shrink-0 text-muted-foreground transition-colors group-open:text-gold" weight="fill" />
                  </summary>
                  <p className="mt-2 max-w-[60ch] text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
