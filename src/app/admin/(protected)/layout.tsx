import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { countPendingAthletes } from "@/lib/data/athletes";
import { countNewTrialRequests } from "@/lib/data/trials";
import { countOpenTrainings } from "@/lib/data/trainings";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { LiveRefresh } from "@/components/realtime/LiveRefresh";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/admin/entrar");
  }

  const [pending, trials, open] = await Promise.all([countPendingAthletes(), countNewTrialRequests(), countOpenTrainings()]);
  const counts = { pending, trials, open };

  return (
    <div className="admin-shell min-h-dvh bg-background">
      <LiveRefresh topic="admin-changes" announceSignups />
      <AdminSidebar counts={counts} />
      <div className="flex min-h-dvh flex-col min-[1000px]:pl-60">
        <AdminHeader counts={counts} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-16 md:px-8 md:pt-8">{children}</main>
      </div>
    </div>
  );
}
