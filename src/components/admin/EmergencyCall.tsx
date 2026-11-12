import { Phone } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";

/** Link "tel:" para o contato de emergência: no celular, um toque já liga. */
export function EmergencyCall({ phone, label = "Ligar", className }: { phone: string | null | undefined; label?: string; className?: string }) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  return (
    <a href={`tel:+55${digits.replace(/^55(?=\d{10,11}$)/, "")}`}
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-destructive px-3 text-sm font-bold text-white hover:bg-destructive/90", className)}>
      <Phone className="size-4" weight="fill" /> {label}
    </a>
  );
}
