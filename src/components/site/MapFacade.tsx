import { SITE } from "@/lib/site/content";

/** O mapa real aparece na seção; lazy evita carregar o iframe junto com a primeira dobra. */
export function MapFacade() {
  return (
    <iframe
      src={SITE.mapsEmbed}
      title={`Mapa com a localização da ${SITE.address.place}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      allowFullScreen
      className="block h-80 w-full border-0 md:h-96"
    />
  );
}
