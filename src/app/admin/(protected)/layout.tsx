import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { BottomNav } from "@/components/admin/BottomNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/admin/entrar");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <AdminHeader actorName={session.actorName} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-24">{children}</main>
      <BottomNav />
    </div>
  );
}
