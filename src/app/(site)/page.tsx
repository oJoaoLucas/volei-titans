import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Barbell,
  MapPin,
  NavigationArrow,
  ShieldStar,
  Clock,
} from "@phosphor-icons/react/dist/ssr";
import { GalleryImage } from "@/components/site/GalleryImage";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Reveal } from "@/components/site/Reveal";
import { HeroSlides } from "@/components/site/HeroSlides";
import { WhatsappMark } from "@/components/site/WhatsappMark";
import { WeekBoard } from "@/components/site/WeekBoard";
import { FaqList } from "@/components/site/FaqList";
import { MapFacade } from "@/components/site/MapFacade";
import { ContactSection } from "@/components/site/ContactSection";
import { listCategories } from "@/lib/data/categories";
import { listPublicGallery } from "@/lib/data/gallery";
import {
  ABOUT,
  BENEFITS,
  CTA,
  FALLBACK_MOSAIC,
  FAQ,
  PHOTOS,
  SITE,
  SPONSORS,
  STEPS,
  WHATSAPP_MESSAGES,
  whatsappHref,
} from "@/lib/site/content";
import { pageMetadata, SITE_DESCRIPTION } from "@/lib/site/metadata";
import { toSiteTurmas } from "@/lib/site/turmas";

// Título e descrição padrão vêm do layout; aqui entra só o endereço canônico da raiz.
export const metadata: Metadata = pageMetadata({
  description: SITE_DESCRIPTION,
  path: "/",
});

// Turmas e fotos mudam pelo painel; as ações do painel revalidam a página na hora.
export const revalidate = 300;

const container = "mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10";

export default async function HomePage() {
  const [categories, featured] = await Promise.all([
    listCategories({ onlyActive: true }).catch(() => []),
    listPublicGallery({ featuredOnly: true, limit: 6 }),
  ]);
  const turmas = toSiteTurmas(categories);

  // sem destaques marcados no painel, o mosaico usa fotos fixas do Instagram
  const mosaic =
    featured.length >= 3
      ? featured.map((p) => ({ src: p.url, width: p.width, height: p.height, alt: p.caption ?? "Foto do Titans" }))
      : FALLBACK_MOSAIC;

  // fotos que passam no fundo do hero: os destaques do painel (se tiver 2 ou mais) ou as fixas
  const heroSlides =
    featured.length >= 2
      ? featured.slice(0, 5).map((p) => ({ src: p.url, width: p.width, height: p.height }))
      : FALLBACK_MOSAIC.slice(0, 4).map((p) => ({ src: p.src, width: p.width, height: p.height }));

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SportsOrganization",
      name: SITE.name,
      legalName: SITE.legalName,
      sport: "Voleibol",
      url: SITE.url,
      logo: `${SITE.url}/site/logo-512.png`,
      email: SITE.email,
      telephone: "+55 19 99899-0714",
      sameAs: [SITE.instagram, SITE.youtube],
      address: {
        "@type": "PostalAddress",
        streetAddress: SITE.address.street,
        addressLocality: "Araras",
        addressRegion: "SP",
        postalCode: SITE.address.cep,
        addressCountry: "BR",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="flex-1">
        {/* ===== Hero ===== */}
        <section id="inicio" className="relative isolate overflow-hidden bg-[#0a0d19]">
          <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[54%]">
            <Image
              src={PHOTOS.hero.src}
              alt={PHOTOS.hero.alt}
              fill
              priority
              sizes="(min-width: 64rem) 54vw, 100vw"
              quality={85}
              className="site-photo object-cover object-[55%_35%] lg:object-[55%_22%]"
            />
            <HeroSlides slides={heroSlides} />
            {/* escurece onde o texto encosta na foto (embaixo no celular, à esquerda no computador) */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d19] via-[#0a0d19]/75 to-[#0a0d19]/10 lg:bg-gradient-to-r lg:from-[#0a0d19] lg:via-[#0a0d19]/15 lg:to-transparent" />
          </div>
          <div aria-hidden="true" className="net-texture absolute inset-y-0 left-0 -z-20 hidden w-1/2 lg:block" />

          <div className={`${container} flex min-h-[100dvh] flex-col justify-end pt-28 pb-10 sm:pb-14 lg:justify-center lg:pb-16`}>
            <div className="max-w-[38rem]">
              <h1 className="text-[clamp(3rem,9vw,6rem)] leading-[0.88] tracking-[0.01em]">
                <span className="site-rise block" style={{ "--d": 60 } as React.CSSProperties}>
                  Mais que vôlei.
                </span>
                <span className="site-rise block text-gold" style={{ "--d": 180 } as React.CSSProperties}>
                  Um time pra fazer parte.
                </span>
              </h1>
              {/* a rede: linha dourada que atravessa até a foto */}
              <span
                aria-hidden="true"
                className="site-line mt-7 block h-[3px] w-full bg-gold lg:w-[calc(100%+14vw)]"
                style={{ "--d": 320 } as React.CSSProperties}
              />
              <p className="site-rise mt-7 max-w-[34ch] text-[1.1rem] leading-relaxed text-white/85" style={{ "--d": 420 } as React.CSSProperties}>
                Treinos de vôlei para adultos em Araras, no feminino e no masculino, 18+ e 30+, com professor na quadra.
              </p>
              <div className="site-rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ "--d": 540 } as React.CSSProperties}>
                <Link
                  href={CTA.trial.href}
                  className="inline-flex h-14 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gold px-6 text-[0.85rem] font-bold sm:px-7 sm:text-base text-[#0a0d19] shadow-[0_10px_30px_rgb(238_187_66/0.25)] transition-[transform,background-color] duration-200 ease-out hover:bg-[#f5c95c] active:scale-[0.97]"
                >
                  {CTA.trial.label}
                  <ArrowRight weight="bold" className="size-5" />
                </Link>
                <a
                  href={whatsappHref(WHATSAPP_MESSAGES.general)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-14 items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-white/30 text-[0.85rem] sm:text-base bg-[#0a0d19]/60 px-7 font-bold text-white transition-[transform,border-color,background-color] duration-200 hover:border-white/60 hover:bg-white/10 active:scale-[0.97]"
                >
                  <WhatsappMark className="size-5" />
                  {CTA.whatsapp.label}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ===== Quem somos ===== */}
        <section id="quem-somos" className="on-light bg-[#f5f6fa] py-10 text-[#0a0d19] md:py-28">
          <div className={`${container} grid gap-8 lg:grid-cols-12 lg:gap-16`}>
            <div className="lg:col-span-7">
              <h2 className="max-w-[16ch] text-[clamp(2rem,5.5vw,4.2rem)] text-[#001854]">{ABOUT.title}</h2>
              <div className="mt-8 flex max-w-[60ch] flex-col gap-4 text-[1.05rem] leading-relaxed text-[#3d4559] [text-wrap:pretty]">
                {ABOUT.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <Reveal delay={0.1}>
                <blockquote className="mt-6 border-t-2 border-gold pt-4 md:mt-10 md:pt-6">
                  <p className="font-heading text-[clamp(1.6rem,3.6vw,2.8rem)] leading-[0.95] tracking-wide text-[#001854]">
                    &ldquo;{ABOUT.quote}&rdquo;
                  </p>
                </blockquote>
              </Reveal>
            </div>
            <Reveal from="curtain" className="relative self-start lg:col-span-5 lg:mt-24">
              <figure>
                <Image
                  src={PHOTOS.hands.src}
                  alt={PHOTOS.hands.alt}
                  width={PHOTOS.hands.width}
                  height={PHOTOS.hands.height}
                  sizes="(min-width: 64rem) 38vw, 100vw"
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
                <figcaption className="mt-3 text-sm text-[#4a5268]">Antes de cada jogo, a roda. Juntos somos mais fortes.</figcaption>
              </figure>
            </Reveal>
          </div>

          <dl className={`${container} mt-8 grid gap-6 md:mt-20 md:grid-cols-3 md:gap-0`}>
            {ABOUT.identity.map((item, i) => (
              <Reveal key={item.term} delay={i * 0.08} className="md:border-l md:border-[#cfd5e2] md:px-8 md:first:border-l-0 md:first:pl-0">
                <dt className="font-heading text-[2.2rem] leading-none tracking-wide text-[#8a6400]">{item.term}</dt>
                <dd className="mt-3 max-w-[30ch] text-[1.02rem] leading-relaxed text-[#3d4559]">{item.text}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        {/* ===== Por que fazer parte ===== */}
        <section className="bg-[#0a0d19] py-10 md:py-28">
          <div className={container}>
            <h2 className="max-w-[18ch] text-[clamp(2rem,5.5vw,4.2rem)]">
                O que você encontra no <span className="text-gold">Titans</span>
              </h2>
            <div className="mt-6 grid gap-6 md:mt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
              {/* foto do time na mesma altura da lista: no computador estica até o fim do bloco, no celular é 3:4 */}
              <Reveal from="curtain" className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:aspect-auto">
                <Image src={PHOTOS.teamMen.src} alt={PHOTOS.teamMen.alt} fill sizes="(min-width: 64rem) 40vw, 100vw" className="object-cover object-[50%_60%]" />
              </Reveal>
              {/* o que o time oferece, em lista: o texto é o conteúdo, sem caixa em volta de cada item */}
              <dl className="grid content-start sm:grid-cols-2 sm:gap-x-10">
                {BENEFITS.map((b) => (
                  <div key={b.key} className="border-t border-white/15 py-4 md:py-6">
                    <dt className={b.key === "competicao" ? "font-heading text-[1.9rem] leading-none tracking-wide text-gold" : "font-heading text-[1.9rem] leading-none tracking-wide"}>
                      {b.title}
                    </dt>
                    <dd className="mt-3 max-w-[34ch] leading-relaxed text-white/75">{b.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* ===== Turmas ===== */}
        <section id="turmas" className="on-light bg-[#f5f6fa] py-10 text-[#0a0d19] md:py-28">
          <div className={`${container} grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16`}>
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="text-[clamp(2.2rem,6vw,4.6rem)] text-[#001854]">Qual noite é a sua?</h2>
              <p className="mt-5 max-w-[40ch] text-[1.05rem] leading-relaxed text-[#3d4559]">
                As turmas são separadas por naipe e por idade. Escolha a sua e marque uma aula experimental.
              </p>
              <ul className="mt-6 flex flex-col gap-3 text-[0.95rem] text-[#3d4559]">
                <li className="flex gap-2.5">
                  <Clock weight="bold" className="mt-0.5 size-5 shrink-0 text-[#001854]" aria-hidden="true" />
                  Treinos à noite, {SITE.trainingWindow}.
                </li>
                <li className="flex gap-2.5">
                  <Barbell weight="bold" className="mt-0.5 size-5 shrink-0 text-[#001854]" aria-hidden="true" />
                  É importante já ter noções básicas de vôlei.
                </li>
                <li className="flex gap-2.5">
                  <ShieldStar weight="bold" className="mt-0.5 size-5 shrink-0 text-[#001854]" aria-hidden="true" />
                  Vagas limitadas por turma.
                </li>
              </ul>
            </div>
            <WeekBoard turmas={turmas} />
          </div>
        </section>

        {/* ===== Conquistas + galeria ===== */}
        <section className="bg-[#0a0d19] py-10 md:py-28">
          <div className={`${container} grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16`}>
            <Reveal from="curtain" className="relative">
              <Image
                src={PHOTOS.trophyTeam.src}
                alt={PHOTOS.trophyTeam.alt}
                width={PHOTOS.trophyTeam.width}
                height={PHOTOS.trophyTeam.height}
                sizes="(min-width: 64rem) 40vw, 100vw"
                quality={85}
                className="aspect-[4/3] w-full rounded-2xl object-cover object-[50%_65%] lg:aspect-[4/5]"
              />
            </Reveal>
            <div>
              <h2 className="text-[clamp(2.2rem,6vw,4.6rem)]">
                  O troféu veio <span className="text-gold">pra casa</span>
                </h2>
              <Reveal delay={0.08}>
                <div className="mt-8 flex items-end gap-4 font-heading leading-none" aria-label="Placar da final: Titans 3, MANDIC 2">
                  <span className="flex flex-col">
                    <span className="text-[clamp(3.6rem,12vw,8.5rem)] text-gold">3</span>
                    <span className="text-xl tracking-wide text-white/80">Titans</span>
                  </span>
                  <span className="pb-10 text-4xl text-white/40" aria-hidden="true">
                    x
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[clamp(3.6rem,12vw,8.5rem)] text-white/90">2</span>
                    <span className="text-xl tracking-wide text-white/80">MANDIC</span>
                  </span>
                </div>
              </Reveal>
              <p className="mt-6 max-w-[52ch] text-[1.05rem] leading-relaxed text-white/80">
                O feminino venceu a MANDIC por 3 sets a 2. Foi jogo de acreditar até o fim, de lutar por cada ponto e de se apoiar
                nos momentos difíceis.
              </p>
              <Reveal delay={0.1} className="mt-10 flex flex-col gap-5 rounded-2xl border border-white/10 bg-[#0f1730] p-4 sm:flex-row sm:items-center">
                <Image
                  src={PHOTOS.teamMen.src}
                  alt={PHOTOS.teamMen.alt}
                  width={PHOTOS.teamMen.width}
                  height={PHOTOS.teamMen.height}
                  sizes="(min-width: 40rem) 12rem, 100vw"
                  className="aspect-[4/3] w-full rounded-xl object-cover object-[50%_65%] sm:w-48"
                />
                <div>
                  <h3 className="text-[1.9rem] leading-none">Masculino 30+</h3>
                  <p className="mt-2 leading-relaxed text-white/75">
                    O time fechou o campeonato com a bandeira erguida e já pensa no próximo. O apito final soou, mas a história está só no
                    começo.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>

          <div className={`${container} mt-10 md:mt-28`}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-[clamp(1.9rem,5vw,3.6rem)]">Dentro e fora da quadra</h2>
              <Link
                href="/galeria"
                className="group inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-bold text-white transition-[border-color,background-color,transform] duration-200 hover:border-gold hover:bg-white/5 active:scale-[0.97]"
              >
                Ver galeria completa
                <ArrowRight weight="bold" className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="mt-6 columns-2 gap-3 md:mt-10 md:columns-3 md:gap-4">
              {mosaic.map((photo, i) => (
                <Reveal key={photo.src} delay={(i % 3) * 0.06} className={`mb-3 break-inside-avoid md:mb-4${i >= 4 ? " max-md:hidden" : ""}`}>
                  <GalleryImage
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes="(min-width: 48rem) 30vw, 50vw"
                    className="w-full rounded-xl bg-[#0f1730]"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <ContactSection />

        {/* ===== Como entrar ===== */}
        <section className="relative isolate overflow-hidden bg-[#001854] py-10 md:py-28">
          {/* Imagem conceitual decorativa; as fotos de atletas e conquistas continuam reais. */}
          <Image src="/site/conceito-quadra.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-right" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#001854]/95 via-[#001854]/85 to-[#001854]/65" />
          <div className={container}>
            <h2 className="text-[clamp(2rem,5.5vw,4.2rem)]">
                Como entrar <span className="text-gold">pro time</span>
              </h2>
            {/* aqui a ordem importa de verdade, então os passos são numerados */}
            <ol className="relative mt-8 grid gap-6 md:mt-14 md:grid-cols-3 md:gap-8">
              <span aria-hidden="true" className="absolute top-8 right-[16%] left-[16%] hidden h-0.5 bg-gold/40 md:block" />
              {STEPS.map((step, i) => (
                <Reveal as="li" key={step.title} delay={i * 0.12} className="relative flex flex-col items-start gap-4 md:items-center md:text-center">
                  <span className="relative grid size-16 place-items-center rounded-full bg-gold font-heading text-4xl leading-none text-[#0a0d19]">
                    {i + 1}
                  </span>
                  <h3 className="text-[2rem] leading-none">{step.title}</h3>
                  <p className="max-w-[30ch] leading-relaxed text-white/80">{step.text}</p>
                </Reveal>
              ))}
            </ol>
            <div className="mt-8 flex justify-start md:mt-14 md:justify-center">
              <Link
                href={CTA.trial.href}
                className="inline-flex h-14 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gold px-6 text-[0.85rem] font-bold sm:px-8 sm:text-base text-[#0a0d19] transition-[transform,background-color] duration-200 hover:bg-[#f5c95c] active:scale-[0.97]"
              >
                {CTA.trial.label}
                <ArrowRight weight="bold" className="size-5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ===== Onde treinamos ===== */}
        <section id="onde" className="on-light bg-[#f5f6fa] py-10 text-[#0a0d19] md:py-28">
          <div className={`${container} grid gap-6 lg:grid-cols-2 lg:gap-16`}>
            <div className="flex flex-col">
              <h2 className="text-[clamp(2rem,5.5vw,4.2rem)] text-[#001854]">Onde treinamos</h2>
              <p className="mt-6 font-heading text-[2rem] leading-none tracking-wide text-[#0a0d19]">{SITE.address.place}</p>
              <p className="mt-3 flex items-start gap-2 text-[1.05rem] leading-relaxed text-[#3d4559]">
                <MapPin weight="fill" className="mt-1 size-5 shrink-0 text-[#001854]" aria-hidden="true" />
                <span>
                  {SITE.address.street}, {SITE.address.district}
                  <br />
                  {SITE.address.city}, CEP {SITE.address.cep}
                </span>
              </p>
              <p className="mt-3 flex items-start gap-2 text-[1.05rem] leading-relaxed text-[#3d4559]">
                <Clock weight="fill" className="mt-1 size-5 shrink-0 text-[#001854]" aria-hidden="true" />
                Quadra coberta, treinos à noite, {SITE.trainingWindow}.
              </p>
              <a
                href={SITE.mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-[#001854] px-6 text-sm font-bold text-white transition-[transform,background-color] duration-200 hover:bg-[#00236f] active:scale-[0.97]"
              >
                <NavigationArrow weight="fill" className="size-4" />
                Como chegar
              </a>
              <div className="mt-8 overflow-hidden rounded-2xl border border-[#d5d9e3] lg:mt-auto">
                <MapFacade />
              </div>
            </div>
            <Reveal from="curtain" className="relative min-h-[14rem] overflow-hidden rounded-2xl lg:min-h-0">
              <Image src={PHOTOS.court.src} alt={PHOTOS.court.alt} fill sizes="(min-width: 64rem) 45vw, 100vw" className="object-cover" />
            </Reveal>
          </div>
        </section>

        {/* ===== Perguntas ===== */}
        <section className="on-light bg-white py-10 text-[#0a0d19] md:py-28">
          <div className={`${container} grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16`}>
            <div>
              <h2 className="text-[clamp(2rem,5.5vw,4.2rem)] text-[#001854]">Perguntas frequentes</h2>
              <p className="mt-5 max-w-[34ch] leading-relaxed text-[#3d4559]">
                Ficou alguma dúvida?{" "}
                <a href={whatsappHref(WHATSAPP_MESSAGES.general)} target="_blank" rel="noopener noreferrer" className="font-bold text-[#004dc5] underline">
                  {CTA.whatsapp.label}
                </a>{" "}
                com a {SITE.whatsapp.contact}.
              </p>
            </div>
            <FaqList items={FAQ} />
          </div>
        </section>

        {/* ===== Apoiadores ===== */}
        <section className="on-light border-t border-[#e3e7ef] bg-[#f5f6fa] py-10 text-[#0a0d19] md:py-24">
          <div className={container}>
            <h2 className="text-[clamp(1.9rem,5vw,3.6rem)] text-[#001854]">Quem apoia o Titans</h2>
            <p className="mt-4 max-w-[52ch] text-[1.05rem] leading-relaxed text-[#3d4559]">
              Essas empresas ajudam a manter o vôlei vivo em Araras. Nosso muito obrigado a cada uma.
            </p>
            <ul className="mt-6 grid grid-cols-3 gap-2 md:mt-10 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
              {SPONSORS.map((s) => (
                <li key={s.file} className="overflow-hidden rounded-xl border border-[#e3e7ef] bg-white">
                  <Image
                    src={`/site/apoiadores/${s.file}.webp`}
                    alt={s.name}
                    width={600}
                    height={453}
                    sizes="(min-width: 64rem) 15vw, (min-width: 40rem) 30vw, 45vw"
                    className="aspect-[4/3] w-full object-contain"
                  />
                </li>
              ))}
            </ul>
            <p className="mt-8 text-[1.02rem] text-[#3d4559]">
              Sua empresa quer estar com a gente?{" "}
              <a href={whatsappHref(WHATSAPP_MESSAGES.sponsor)} target="_blank" rel="noopener noreferrer" className="font-bold text-[#004dc5] underline">
                {CTA.whatsapp.label}
              </a>
              .
            </p>
          </div>
        </section>

        {/* ===== Chamada final ===== */}
        <section className="relative isolate overflow-hidden bg-[#0a0d19] pt-24 pb-52 md:py-36">
          {/* enquadra na bandeira (terço de baixo e à direita da foto); x só pesa no celular, onde a foto é cortada dos lados */}
          <Image src={PHOTOS.teamWomen.src} alt="" fill sizes="100vw" className="-z-10 object-cover object-[63%_79%]" />
          {/* celular: escurece em cima (texto) e libera embaixo, onde fica a bandeira; computador: escurece só o lado do texto */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0a0d19]/90 via-[#0a0d19]/65 via-55% to-[#0a0d19]/0 md:bg-gradient-to-r md:from-[#0a0d19] md:from-25% md:via-[#0a0d19]/70 md:via-45% md:to-[#0a0d19]/0"
          />
          <div className={container}>
            <h2 className="max-w-[12ch] text-[clamp(2.8rem,8vw,6rem)] leading-[0.88]">
                Vem pro <span className="text-gold">time.</span>
              </h2>
            <p className="mt-6 max-w-[40ch] text-[1.1rem] leading-relaxed text-white/85">
              As vagas são limitadas por turma. Marque sua aula experimental e venha treinar com a gente.
            </p>
            <Link
              href={CTA.trial.href}
              className="mt-9 inline-flex h-16 items-center justify-center gap-3 whitespace-nowrap rounded-full bg-gold px-7 text-[0.9rem] font-bold sm:px-9 sm:text-lg text-[#0a0d19] shadow-[0_12px_36px_rgb(238_187_66/0.3)] transition-[transform,background-color] duration-200 hover:bg-[#f5c95c] active:scale-[0.97]"
            >
              {CTA.trial.label}
              <ArrowRight weight="bold" className="size-5" />
            </Link>
          </div>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
