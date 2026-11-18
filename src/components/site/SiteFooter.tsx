import Link from "next/link";
import { EnvelopeSimple, InstagramLogo, MapPin, YoutubeLogo } from "@phosphor-icons/react/dist/ssr";
import { WhatsappMark } from "@/components/site/WhatsappMark";
import { Logo } from "@/components/brand/Logo";
import { CTA, SITE, WHATSAPP_MESSAGES, whatsappHref } from "@/lib/site/content";

// min-h-11: no celular cada link do rodapé precisa de pelo menos 44px de altura pra tocar
const linkClass = "min-h-11 text-white/70 transition-colors duration-200 hover:text-white";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-gold/25 bg-[#070a14] text-white">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr] lg:px-10">
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-3" aria-label="Vôlei Titans Araras, ir para o início">
            <Logo size={52} priority={false} />
            <span className="font-heading text-3xl leading-none tracking-wide">
              Titans <span className="text-gold">Araras</span>
            </span>
          </Link>
          <p className="max-w-[36ch] text-sm leading-relaxed text-white/70">
            {SITE.legalName}. Vôlei em Araras/SP, no feminino e no masculino: turmas 18+, 30+ e Titans Teens.
          </p>
          <div className="flex gap-2">
            <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram do Titans" className="grid size-11 place-items-center rounded-full border border-white/15 text-white/80 transition-[color,border-color,transform] duration-200 hover:border-gold hover:text-gold active:scale-95">
              <InstagramLogo className="size-5" />
            </a>
            <a href={SITE.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube do Titans" className="grid size-11 place-items-center rounded-full border border-white/15 text-white/80 transition-[color,border-color,transform] duration-200 hover:border-gold hover:text-gold active:scale-95">
              <YoutubeLogo className="size-5" />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-1 text-sm">
          <h2 className="mb-2 font-heading text-2xl tracking-wide text-gold">Contato</h2>
          <a href={whatsappHref(WHATSAPP_MESSAGES.general)} target="_blank" rel="noopener noreferrer" className={`${linkClass} flex items-center gap-2`}>
            <WhatsappMark className="size-4" />
            <span>
              {SITE.whatsapp.label}
              <span className="block text-white/50">{SITE.whatsapp.contact}</span>
            </span>
          </a>
          <a href={`mailto:${SITE.email}`} className={`${linkClass} flex items-center gap-2 break-all`}>
            <EnvelopeSimple className="size-4 shrink-0" />
            {SITE.email}
          </a>
          <a href={SITE.mapsLink} target="_blank" rel="noopener noreferrer" className={`${linkClass} flex items-center gap-2 py-1`}>
            <MapPin className="size-4 shrink-0" />
            <span>
              {SITE.address.place}
              <span className="block text-white/50">
                {SITE.address.street}, {SITE.address.district}, {SITE.address.city}
              </span>
            </span>
          </a>
        </div>

        <nav aria-label="Links do rodapé" className="flex flex-col text-sm">
          <h2 className="mb-2 font-heading text-2xl tracking-wide text-gold">No site</h2>
          <Link href={CTA.trial.href} className={`${linkClass} flex items-center`}>
            Aula experimental
          </Link>
          <Link href="/inscricao" className={`${linkClass} flex items-center`}>
            Ficha de inscrição
          </Link>
          <Link href="/novidades" className={`${linkClass} flex items-center`}>
            Novidades
          </Link>
          <Link href="/galeria" className={`${linkClass} flex items-center`}>
            Galeria de fotos
          </Link>
          <Link href="/privacidade" className={`${linkClass} flex items-center`}>
            Política de privacidade
          </Link>
          <Link href="/termos" className={`${linkClass} flex items-center`}>
            Termos de uso
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1320px] px-4 py-5 text-xs text-white/50 sm:px-6 lg:px-10">
          © {year} {SITE.legalName}. Fotos do time publicadas no Instagram oficial.
        </p>
      </div>
    </footer>
  );
}
