import { ArrowDown, CalendarBlank, CheckCircle, LockKey } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { Button } from "@/components/ui/button";
import { LiveRefresh } from "@/components/realtime/LiveRefresh";
import { listCategories } from "@/lib/data/categories";
import { WEEKDAY_NAMES } from "@/lib/utils/format";
import type { Category } from "@/lib/types";
import { publicSignupAction } from "./actions";

export const metadata = {
  title: "Inscrição no Titans Araras",
  description: "Preencha a ficha e entre para o time de vôlei Titans Araras. A comissão técnica confirma o seu cadastro.",
};

// as turmas mudam no banco, então a página não pode ser fixada no build
export const dynamic = "force-dynamic";

function scheduleLabel(c: Category): string {
  if (c.training_days.length === 0) return "Sem dia fixo";
  const days = [...c.training_days].sort().map((d) => WEEKDAY_NAMES[d].slice(0, 3));
  const list = days.length > 1 ? `${days.slice(0, -1).join(", ")} e ${days.at(-1)}` : days[0];
  return c.training_time ? `${list}, ${c.training_time.slice(0, 5)}` : list;
}

const STEPS = [
  "Preencha a ficha ao lado com os seus dados.",
  "A comissão técnica confere e confirma o seu cadastro.",
  "Depois da confirmação, entramos em contato com você.",
];

const FAQ = [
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

export default async function InscricaoPage() {
  const categories = await listCategories({ onlyActive: true });

  return (
    <div className="dark min-h-dvh bg-background text-foreground">
      <LiveRefresh topic="public-changes" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-6 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-12">
        {/* Apresentação: no desktop fica fixa ao lado da ficha */}
        <aside className="flex flex-col gap-8 lg:sticky lg:top-12 lg:self-start">
          <section className="relative overflow-hidden rounded-3xl bg-header px-6 pt-8 pb-7 text-header-foreground animate-in fade-in slide-in-from-bottom-2 duration-700 motion-reduce:animate-none">
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/50 blur-3xl" />
            <Logo size={132} className="relative drop-shadow-xl" />
            <h1 className="relative mt-5 text-7xl leading-[0.9] sm:text-8xl">
              Entre pro
              <br />
              time
            </h1>
            <p className="relative mt-3 max-w-[30ch] text-lg text-header-foreground/85">
              Ficha de inscrição do Titans Araras, time de vôlei amador.
            </p>
            <Button asChild variant="gold" size="lg" className="relative mt-6 w-full lg:hidden">
              <a href="#ficha">
                Preencher a ficha <ArrowDown className="size-5" weight="bold" />
              </a>
            </Button>
          </section>

          {categories.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 text-4xl">
                <CalendarBlank className="size-7 text-gold" weight="fill" /> Turmas e horários
              </h2>
              <ul className="mt-2 divide-y divide-border">
                {categories.map((c) => (
                  <li key={c.id} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="font-semibold">{c.name}</span>
                    <span className="text-right text-muted-foreground">{scheduleLabel(c)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-4xl">Como funciona</h2>
            <ol className="mt-3 flex flex-col gap-3">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold font-heading text-2xl leading-none text-gold-foreground">
                    {i + 1}
                  </span>
                  <span className="pt-1 leading-snug">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>

        {/* Ficha */}
        <main id="ficha" className="scroll-mt-6 min-w-0">
          <AthleteForm
            mode="public"
            categories={categories}
            action={publicSignupAction}
            submitLabel="Enviar inscrição"
          />

          <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
            <LockKey className="mt-0.5 size-4 shrink-0" weight="fill" />
            Seus dados ficam guardados com a comissão técnica e não aparecem para outros atletas.
          </p>

          <section className="mt-12">
            <h2 className="text-4xl">Dúvidas</h2>
            <div className="mt-2 divide-y divide-border">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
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
