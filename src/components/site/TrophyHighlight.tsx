import Image from "next/image";
import { Reveal } from "@/components/site/Reveal";
import { PHOTOS } from "@/lib/site/content";

/** Bloco do troféu (foto, placar da final e cartão do Masculino 30+). Aparece quando não há notícia publicada. */
export function TrophyHighlight({ containerClass }: { containerClass: string }) {
  return (
    <div className={`${containerClass} grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16`}>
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
  );
}
