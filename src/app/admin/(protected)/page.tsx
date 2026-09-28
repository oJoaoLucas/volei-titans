import Link from "next/link";
import {
  CalendarCheck,
  Inbox,
  Wallet,
  ChartColumnBig,
  Cake,
  MessageCircle,
  AlertTriangle,
} from "lucide-react";
import { getDashboardData } from "@/lib/data/dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate, todayInSaoPaulo, MONTH_NAMES } from "@/lib/utils/format";
import { whatsappCobranca, whatsappFaltas, whatsappAniversario } from "@/lib/utils/whatsapp";

export default async function AdminHomePage() {
  const data = await getDashboardData();
  const monthLabel = MONTH_NAMES[Number(todayInSaoPaulo().slice(5, 7)) - 1];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Início</h1>

      <Button asChild variant="gold" size="lg" className="h-16 text-lg">
        <Link href={data.todayTraining ? `/admin/treinos/${data.todayTraining.id}` : "/admin/treinos"}>
          <CalendarCheck className="size-6" /> Fazer chamada de hoje
        </Link>
      </Button>

      {data.pendingCount > 0 && (
        <Link href="/admin/inscricoes">
          <Card>
            <CardContent className="flex items-center gap-3">
              <Inbox className="size-8 text-primary" />
              <div className="flex-1">
                <p className="text-lg font-bold">{data.pendingCount} inscrição(ões) pendente(s)</p>
                <p className="text-muted-foreground">Toque para aprovar</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="size-6 text-primary" />
            <p className="font-heading text-sm uppercase text-muted-foreground">
              Mensalidades — {monthLabel}
            </p>
          </div>
          <div className="flex justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Recebido</p>
              <p className="text-xl font-bold text-success">{formatCurrency(data.feesSummary.received)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pendente</p>
              <p className="text-xl font-bold text-gold-text">{formatCurrency(data.feesSummary.pending)}</p>
            </div>
          </div>
          {data.feesSummary.overdue.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <p className="text-sm font-bold text-destructive">Atrasados</p>
              {data.feesSummary.overdue.slice(0, 5).map((fee) => {
                const athlete = fee.athletes;
                if (!athlete) return null;
                return (
                  <div key={fee.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{athlete.full_name}</span>
                    <Button variant="whatsapp" size="sm" asChild>
                      <a
                        href={whatsappCobranca({
                          phone: athlete.phone,
                          firstName: athlete.full_name.split(" ")[0],
                          monthLabel,
                          amount: Number(fee.amount),
                        })}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="size-4" /> Cobrar
                      </a>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
          <Button variant="outline" asChild>
            <Link href="/admin/mensalidades">Ver mensalidades</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <ChartColumnBig className="size-6 text-primary" />
            <p className="font-heading text-sm uppercase text-muted-foreground">Presença do mês</p>
          </div>
          <p className="text-3xl font-bold">
            {data.avgAttendancePct !== null ? `${data.avgAttendancePct}%` : "—"}
          </p>
          {data.athletesOnAlert.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <p className="flex items-center gap-1.5 text-sm font-bold text-destructive">
                <AlertTriangle className="size-4" /> 3 faltas seguidas
              </p>
              {data.athletesOnAlert.map((athlete) => (
                <div key={athlete.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{athlete.full_name}</span>
                  <Button variant="whatsapp" size="sm" asChild>
                    <a
                      href={whatsappFaltas(athlete.phone, athlete.full_name.split(" ")[0])}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle className="size-4" /> Chamar
                    </a>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {(data.birthdaysToday.length > 0 || data.birthdaysRest.length > 0) && (
        <Card>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Cake className="size-6 text-primary" />
              <p className="font-heading text-sm uppercase text-muted-foreground">Aniversariantes</p>
            </div>
            {data.birthdaysToday.map((athlete) => (
              <div key={athlete.id} className="flex items-center justify-between gap-2 rounded-field bg-gold/15 p-2">
                <span className="font-bold">🎂 {athlete.full_name} — hoje!</span>
                <Button variant="whatsapp" size="sm" asChild>
                  <a
                    href={whatsappAniversario(athlete.phone, athlete.full_name.split(" ")[0])}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="size-4" /> Parabéns
                  </a>
                </Button>
              </div>
            ))}
            {data.birthdaysRest.map((athlete) => (
              <div key={athlete.id} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  {athlete.full_name} — {athlete.birth_date.slice(8, 10)}/{athlete.birth_date.slice(5, 7)}
                </span>
                <Button variant="whatsapp" size="sm" asChild>
                  <a
                    href={whatsappAniversario(athlete.phone, athlete.full_name.split(" ")[0])}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="size-4" />
                  </a>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {data.upcomingTrainings.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <CalendarCheck className="size-6 text-primary" />
              <p className="font-heading text-sm uppercase text-muted-foreground">Próximos treinos</p>
            </div>
            {data.upcomingTrainings.map((training) => (
              <Link
                key={training.id}
                href={`/admin/treinos/${training.id}`}
                className="flex items-center justify-between gap-2"
              >
                <span>{formatDate(training.date)}</span>
                <span className="text-muted-foreground">
                  {training.categories?.name ?? "Todas as categorias"}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
