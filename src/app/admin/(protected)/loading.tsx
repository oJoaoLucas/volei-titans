import { Skeleton, SkeletonHeader, SkeletonShell } from "@/components/admin/Skeleton";

/** Estrutura do Início (e de páginas sem skeleton próprio) enquanto o servidor busca os dados: mesmo espaço, sem pular. */
export default function AdminLoading() {
  return (
    <SkeletonShell>
      <SkeletonHeader />
      <Skeleton className="h-52 rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-2xl" />
    </SkeletonShell>
  );
}
