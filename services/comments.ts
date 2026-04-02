import type { SupabaseClient } from "@supabase/supabase-js";
import type { CommentWithAuthor } from "@/types";

const COMMENT_SELECT = `
  id,
  post_id,
  user_id,
  parent_id,
  content,
  created_at,
  author:users!inner (
    id,
    username,
    display_name,
    avatar_url,
    bio,
    created_at
  )
`;

export async function listCommentsForPost(
  supabase: SupabaseClient,
  postId: string,
): Promise<CommentWithAuthor[]> {
  const { data, error } = await supabase
    .from("comments")
    .select(COMMENT_SELECT)
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as CommentWithAuthor[];
}

export function nestComments(
  flat: CommentWithAuthor[],
): CommentWithAuthor[] {
  const map = new Map<string, CommentWithAuthor>();
  for (const c of flat) {
    map.set(c.id, { ...c, replies: [] });
  }
  const roots: CommentWithAuthor[] = [];
  for (const c of flat) {
    const node = map.get(c.id)!;
    if (c.parent_id && map.has(c.parent_id)) {
      map.get(c.parent_id)!.replies!.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export async function addComment(
  supabase: SupabaseClient,
  input: {
    postId: string;
    userId: string;
    content: string;
    parentId?: string | null;
  },
) {
  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: input.postId,
      user_id: input.userId,
      content: input.content.trim(),
      parent_id: input.parentId ?? null,
    })
    .select(COMMENT_SELECT)
    .single();
  if (error) throw error;
  return data as unknown as CommentWithAuthor;
}

export async function deleteComment(
  supabase: SupabaseClient,
  commentId: string,
  userId: string,
) {
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", userId);
  if (error) throw error;
}
