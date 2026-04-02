import type { SupabaseClient } from "@supabase/supabase-js";

export async function toggleLike(
  supabase: SupabaseClient,
  userId: string,
  postId: string,
  currentlyLiked: boolean,
) {
  if (currentlyLiked) {
    const { error } = await supabase
      .from("likes")
      .delete()
      .eq("user_id", userId)
      .eq("post_id", postId);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from("likes").insert({
    user_id: userId,
    post_id: postId,
  });
  if (error) throw error;
  return true;
}
