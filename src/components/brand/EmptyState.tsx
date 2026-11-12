import type { ReactNode } from "react";
import type { ComponentType } from "react";

type Icon = ComponentType<{ className?: string; weight?: "duotone" | "regular" | "bold" | "fill" }>;

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: Icon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card px-6 py-12 text-center">
      <Icon className="size-10 text-primary" weight="duotone" />
      <p className="text-base font-bold">{title}</p>
      {description && <p className="max-w-xs text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
