import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { countPendingAthletes } from "@/lib/data/athletes";
import { AdminHeader } from "@/components/admin/AdminHeader";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/admin/entrar");
  }

  const pendingCount = await countPendingAthletes();

  return (
    <div className="flex min-h-dvh flex-col">
      <AdminHeader pendingCount={pendingCount} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 md:px-6">{children}</main>
    </div>
  );
}
