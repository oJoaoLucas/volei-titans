import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card px-6 py-12 text-center">
      <Icon className="size-10 text-muted-foreground" strokeWidth={1.5} />
      <p className="text-lg font-bold">{title}</p>
      {description && <p className="max-w-xs text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
