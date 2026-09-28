import { redirect } from "next/navigation";

export default function PresencaRedirect() {
  redirect("/admin/relatorios?aba=presenca");
}
