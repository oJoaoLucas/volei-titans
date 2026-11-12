import { Skeleton, SkeletonHeader, SkeletonRows, SkeletonShell } from "@/components/admin/Skeleton";

/** Carregando: título, total e a lista, no mesmo lugar em que vão aparecer. */
export default function Loading() {
  return (
    <SkeletonShell>
      <SkeletonHeader />
      <Skeleton className="h-24 w-full rounded-2xl sm:max-w-sm" />
      <SkeletonRows />
    </SkeletonShell>
  );
}
