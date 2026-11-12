import Link from "next/link";
import { CaretRight, PencilSimpleLine } from "@phosphor-icons/react/dist/ssr";
import { WEEKDAY_NAMES, todayInSaoPaulo } from "@/lib/utils/format";
import type { AttendanceCounts } from "@/lib/data/trainings";
import type { Training } from "@/lib/types";

/**
 * Chamadas abertas que ainda não foram fechadas, de qualquer data. Fica no Início e na tela de Chamada
 * para ninguém esquecer uma chamada pela metade: um toque e a pessoa continua de onde parou.
 */
export function OpenTrainings({ trainings }: { trainings: (Training & { counts: AttendanceCounts })[] }) {
  if (trainings.length === 0) return null;
  const today = todayInSaoPaulo();

  return (
    <section aria-label="Chamadas abertas" className="rounded-2xl border border-gold bg-gold/15 p-4 md:p-5">
      <h2 className="flex items-center gap-2 text-xl">
        <PencilSimpleLine className="size-6 text-gold-text" weight="fill" />
        {trainings.length === 1 ? "1 chamada aberta" : `${trainings.length} chamadas abertas`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Em andamento: falta tocar em &ldquo;Chamada feita&rdquo;, então ainda não contam nos relatórios.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {trainings.map((t) => {
          const [, m, d] = t.date.split("-");
          const weekday = WEEKDAY_NAMES[new Date(`${t.date}T12:00:00Z`).getUTCDay()].slice(0, 3);
          const saved = t.counts.presente + t.counts.faltou + t.counts.justificada;
          return (
            <li key={t.id}>
              <Link
                href={`/admin/chamada/${t.id}`}
                className="flex items-center gap-3 rounded-xl bg-card px-3.5 py-3 transition-[transform,background-color] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base leading-tight font-bold">{t.categories?.name ?? "Todas as turmas"}</span>
                  <span className="block text-sm text-muted-foreground">
                    {t.date === today ? "Hoje" : `${weekday}, ${d}/${m}`}
                    {saved > 0
                      ? `, ${t.counts.presente} ${t.counts.presente === 1 ? "presente" : "presentes"} e ${t.counts.faltou} ${t.counts.faltou === 1 ? "falta" : "faltas"} salvas`
                      : ", nada salvo ainda"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary">
                  Continuar <CaretRight className="size-4" weight="bold" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
