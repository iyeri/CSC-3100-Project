import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "./types.ts";

async function getUserReads(
  supabase: SupabaseClient<Database>,
  userId: Tables<"users">["uid"],
) {
  const { data, error } = await supabase
    .from("user_reads")
    .select("book_id, books(*)")
    .eq("user_id", userId);

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

async function addUserRead(
  supabase: SupabaseClient<Database>,
  userId: Tables<"users">["uid"],
  bookId: Tables<"books">["book_id"],
) {
  const { data, error } = await supabase
    .from("user_reads")
    .insert({ user_id: userId, book_id: bookId })
    .select("book_id, books(*)");

  if (error) {
    if (error.code === "23505") {
      return [];
    }

    console.error(error);
    return;
  }

  return data;
}

async function deleteUserRead(
  supabase: SupabaseClient<Database>,
  userId: Tables<"users">["uid"],
  bookId: Tables<"books">["book_id"],
) {
  const { data, error } = await supabase
    .from("user_reads")
    .delete()
    .eq("user_id", userId)
    .eq("book_id", bookId)
    .select();

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

export default { getUserReads, addUserRead, deleteUserRead };
