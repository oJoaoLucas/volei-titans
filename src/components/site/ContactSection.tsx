import Link from "next/link";
import { ArrowRight, ArrowUpRight, EnvelopeSimple, InstagramLogo, YoutubeLogo } from "@phosphor-icons/react/dist/ssr";
import { CONTACT, CTA } from "@/lib/site/content";
import { Reveal } from "@/components/site/Reveal";
import { WhatsappMark } from "@/components/site/WhatsappMark";

const ICONS = { whatsapp: WhatsappMark, email: EnvelopeSimple, instagram: InstagramLogo, youtube: YoutubeLogo };

export function ContactSection() {
  return (
    <section id="contato" className="on-light bg-[#e9edf6] py-20 text-[#0a0d19] md:py-28">
      <div className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:px-10">
        <Reveal>
          <h2 className="text-[clamp(2.6rem,5.5vw,4.2rem)] text-[#001854]">{CONTACT.title}</h2>
          <p className="mt-5 max-w-[40ch] text-[1.05rem] leading-relaxed text-[#3d4559]">{CONTACT.intro}</p>
          <div className="mt-8 flex flex-col items-start gap-5">
            <Link href={CTA.trial.href} className="inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#001854] px-6 text-[0.85rem] font-bold text-white transition-transform active:scale-[0.97] sm:text-base">
              {CTA.trial.label}<ArrowRight aria-hidden="true" weight="bold" className="size-5" />
            </Link>
            <Link href="/inscricao" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#004dc5] underline">
              {CONTACT.signup}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </div>
        </Reveal>
        <ul className="divide-y divide-[#c9cfdc] border-y border-[#c9cfdc]">
          {CONTACT.channels.map((channel) => {
            const Icon = ICONS[channel.key];
            const external = channel.key !== "email";
            return (
              <li key={channel.key}>
                <a href={channel.href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="group flex items-center gap-4 py-6 transition-colors hover:bg-white/40">
                  <Icon aria-hidden="true" weight="duotone" className="size-7 shrink-0 text-[#001854]" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[#001854]">{channel.label}</span>
                    <span className="mt-1 block break-words text-[0.85rem] text-[#3d4559]">{channel.detail}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 text-[#004dc5] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
