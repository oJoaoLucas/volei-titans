import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { seesTeam } from "@/lib/auth/roles";
import { countPendingAthletes } from "@/lib/data/athletes";
import { countNewTrialRequests } from "@/lib/data/trials";
import { countOpenTrainings } from "@/lib/data/trainings";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { LiveRefresh } from "@/components/realtime/LiveRefresh";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    // ?sair=1: o proxy apaga o cookie (se a sessão foi derrubada, ele ainda parece válido e daria volta infinita)
    redirect("/admin/entrar?sair=1");
  }

  // os números do menu são de inscrições, aulas e chamadas: o financeiro não vê essas telas
  const team = seesTeam(session.role);
  const [pending, trials, open] = team
    ? await Promise.all([countPendingAthletes(), countNewTrialRequests(), countOpenTrainings()])
    : [0, 0, 0];
  const counts = { pending, trials, open };

  return (
    <div className="admin-shell min-h-dvh bg-background">
      <LiveRefresh topic="admin-changes" announceSignups={team} />
      <AdminSidebar counts={counts} role={session.role} />
      <div className="flex min-h-dvh flex-col min-[1000px]:pl-64">
        <AdminHeader counts={counts} role={session.role} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-16 md:px-8 md:pt-8">{children}</main>
      </div>
    </div>
  );
}
