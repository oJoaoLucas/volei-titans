import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { InstagramPost } from "@/lib/types";

/** Máximo de posts na landing: o embed do Instagram é pesado, mais que isso deixa a página lenta. */
export const MAX_INSTAGRAM_POSTS = 6;

export async function listInstagramPosts(): Promise<InstagramPost[]> {
  const { data, error } = await supabaseAdmin
    .from("instagram_posts")
    .select("*")
    .order("position")
    .order("created_at");
  if (error) {
    console.error("[instagram] falha ao listar:", error.message);
    return [];
  }
  return data as InstagramPost[];
}

export async function addInstagramPost(input: { shortcode: string; kind: "p" | "reel"; created_by: string }) {
  const current = await listInstagramPosts();
  const position = current.reduce((max, p) => Math.max(max, p.position), -1) + 1;
  const { error } = await supabaseAdmin.from("instagram_posts").insert({ ...input, position });
  if (error) {
    if (error.code === "23505") throw new Error("Esse post já está na lista.");
    throw new Error(error.message);
  }
}

export async function deleteInstagramPost(id: string) {
  const { error } = await supabaseAdmin.from("instagram_posts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Grava a nova ordem (lista de ids na ordem em que devem aparecer). */
export async function reorderInstagramPosts(ids: string[]) {
  await Promise.all(
    ids.map((id, position) => supabaseAdmin.from("instagram_posts").update({ position }).eq("id", id))
  );
}
