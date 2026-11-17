import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { galleryPhotoUrl } from "@/lib/data/gallery";
import type { SiteNews } from "@/lib/types";

export type PublicNews = Pick<SiteNews, "id" | "slug" | "title" | "summary" | "body" | "news_date" | "instagram_url"> & {
  cover: { url: string; width: number; height: number } | null;
};

function toPublic(n: SiteNews): PublicNews {
  return {
    id: n.id,
    slug: n.slug,
    title: n.title,
    summary: n.summary,
    body: n.body,
    news_date: n.news_date,
    instagram_url: n.instagram_url,
    cover:
      n.cover_path && n.cover_width && n.cover_height
        ? { url: galleryPhotoUrl(n.cover_path), width: n.cover_width, height: n.cover_height }
        : null,
  };
}

/** Notícias publicadas, da mais nova para a mais antiga. */
export async function listPublicNews({ limit }: { limit?: number } = {}): Promise<PublicNews[]> {
  let query = supabaseAdmin
    .from("site_news")
    .select("*")
    .eq("published", true)
    .order("news_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  // o site não pode cair se as notícias falharem (ou se a tabela ainda não existir): fica sem a seção
  if (error) {
    console.error("[news] falha ao listar:", error.message);
    return [];
  }
  return (data as SiteNews[]).map(toPublic);
}

export async function getPublicNewsBySlug(slug: string): Promise<PublicNews | null> {
  const { data, error } = await supabaseAdmin
    .from("site_news")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) {
    console.error("[news] falha ao abrir:", error.message);
    return null;
  }
  return data ? toPublic(data as SiteNews) : null;
}

/** Todas as notícias (publicadas e rascunhos), para o painel. */
export async function listNewsForAdmin(): Promise<(SiteNews & { cover_url: string | null })[]> {
  const { data, error } = await supabaseAdmin
    .from("site_news")
    .select("*")
    .order("news_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as SiteNews[]).map((n) => ({ ...n, cover_url: n.cover_path ? galleryPhotoUrl(n.cover_path) : null }));
}

export async function getNews(id: string): Promise<SiteNews | null> {
  const { data, error } = await supabaseAdmin.from("site_news").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as SiteNews | null;
}

export async function slugTaken(slug: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from("site_news").select("id", { count: "exact", head: true }).eq("slug", slug);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

type NewsFields = Pick<
  SiteNews,
  "title" | "summary" | "body" | "news_date" | "instagram_url" | "published" | "cover_path" | "cover_width" | "cover_height"
>;

export async function createNews(input: NewsFields & { slug: string; created_by: string }): Promise<SiteNews> {
  const { data, error } = await supabaseAdmin.from("site_news").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return data as SiteNews;
}

export async function updateNews(id: string, input: Partial<NewsFields>) {
  const { error } = await supabaseAdmin
    .from("site_news")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteNewsRow(id: string) {
  const { error } = await supabaseAdmin.from("site_news").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * A capa de uma notícia pode ser o mesmo arquivo de uma foto da galeria (ou de outra notícia).
 * Antes de apagar um arquivo do bucket, confira aqui se mais alguém ainda usa.
 * Na dúvida (consulta falhou), responde "em uso": sobrar um arquivo é melhor que quebrar uma foto.
 */
export async function galleryFileInUse(path: string): Promise<boolean> {
  const [photos, news] = await Promise.all([
    supabaseAdmin.from("gallery_photos").select("id", { count: "exact", head: true }).eq("storage_path", path),
    supabaseAdmin.from("site_news").select("id", { count: "exact", head: true }).eq("cover_path", path),
  ]);
  if (photos.error) return true;
  // a tabela de notícias pode ainda não existir (antes da migration 0029): aí só a galeria conta
  const newsCount = news.error ? 0 : (news.count ?? 0);
  return (photos.count ?? 0) + newsCount > 0;
}
