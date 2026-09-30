import { Skeleton, SkeletonHeader, SkeletonRows, SkeletonShell } from "@/components/admin/Skeleton";

/** Carregando: título, calendário ou filtros e a lista. */
export default function Loading() {
  return (
    <SkeletonShell>
      <SkeletonHeader />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <Skeleton className="h-80 rounded-3xl" />
        <SkeletonRows rows={4} />
      </div>
    </SkeletonShell>
  );
}
