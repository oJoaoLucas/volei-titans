import { Skeleton, SkeletonHeader, SkeletonRows, SkeletonShell } from "@/components/admin/Skeleton";

/** Carregando: título, fundamentos e o ranking, no mesmo lugar em que vão aparecer. */
export default function Loading() {
  return (
    <SkeletonShell>
      <SkeletonHeader />
      <Skeleton className="h-16 w-full" />
      <SkeletonRows />
    </SkeletonShell>
  );
}
