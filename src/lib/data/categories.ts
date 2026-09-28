import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Category } from "@/lib/types";

export async function listCategories({ onlyActive = false } = {}): Promise<Category[]> {
  let query = supabaseAdmin.from("categories").select("*").order("name");
  if (onlyActive) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function getCategory(id: string): Promise<Category | null> {
  const { data, error } = await supabaseAdmin
    .from("categories")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createCategory(input: {
  name: string;
  training_days: number[];
  training_time: string | null;
  active: boolean;
}) {
  const { data, error } = await supabaseAdmin
    .from("categories")
    .insert(input)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateCategory(
  id: string,
  input: Partial<{
    name: string;
    training_days: number[];
    training_time: string | null;
    active: boolean;
  }>
) {
  const { data, error } = await supabaseAdmin
    .from("categories")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}
