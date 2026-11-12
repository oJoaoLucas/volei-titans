import { Skeleton, SkeletonHeader, SkeletonRows, SkeletonShell } from "@/components/admin/Skeleton";

/** Carregando: título, filtros e a lista, no mesmo lugar em que vão aparecer. */
export default function Loading() {
  return (
    <SkeletonShell>
      <SkeletonHeader />
      <Skeleton className="h-11 w-full rounded-full md:max-w-md" />
      <Skeleton className="h-10 w-full" />
      <SkeletonRows />
    </SkeletonShell>
  );
}
