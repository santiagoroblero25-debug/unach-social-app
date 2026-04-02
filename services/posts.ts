import type { SupabaseClient } from "@supabase/supabase-js";
import type { Post, PostImage, PostWithAuthor } from "@/types";

const POST_SELECT = `
  id,
  user_id,
  group_id,
  content,
  likes_count,
  comments_count,
  created_at,
  author:users!inner (
    id,
    username,
    display_name,
    avatar_url,
    bio,
    created_at
  ),
  images:post_images (*)
`;

export async function listGlobalFeed(
  supabase: SupabaseClient,
  opts: { limit?: number; offset?: number },
): Promise<{ posts: PostWithAuthor[]; hasMore: boolean }> {
  const limit = Math.min(opts.limit ?? 20, 50);
  const offset = opts.offset ?? 0;
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .is("group_id", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit);
  if (error) throw error;
  const rows = (data ?? []) as unknown as PostWithAuthor[];
  const hasMore = rows.length > limit;
  const posts = hasMore ? rows.slice(0, limit) : rows;
  return { posts, hasMore };
}

export async function listGroupFeed(
  supabase: SupabaseClient,
  groupId: string,
  opts: { limit?: number; offset?: number },
): Promise<{ posts: PostWithAuthor[]; hasMore: boolean }> {
  const limit = Math.min(opts.limit ?? 20, 50);
  const offset = opts.offset ?? 0;
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit);
  if (error) throw error;
  const rows = (data ?? []) as unknown as PostWithAuthor[];
  const hasMore = rows.length > limit;
  const posts = hasMore ? rows.slice(0, limit) : rows;
  return { posts, hasMore };
}

export async function listUserPosts(
  supabase: SupabaseClient,
  userId: string,
  opts: { limit?: number; offset?: number },
): Promise<{ posts: PostWithAuthor[]; hasMore: boolean }> {
  const limit = Math.min(opts.limit ?? 20, 50);
  const offset = opts.offset ?? 0;
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("user_id", userId)
    .is("group_id", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit);
  if (error) throw error;
  const rows = (data ?? []) as unknown as PostWithAuthor[];
  const hasMore = rows.length > limit;
  const posts = hasMore ? rows.slice(0, limit) : rows;
  return { posts, hasMore };
}

export async function getPostById(
  supabase: SupabaseClient,
  postId: string,
): Promise<PostWithAuthor | null> {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("id", postId)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as PostWithAuthor | null;
}

export async function createPost(
  supabase: SupabaseClient,
  input: {
    userId: string;
    content: string;
    groupId?: string | null;
    imagePaths?: string[];
  },
): Promise<{ post: Post; images: PostImage[] }> {
  const { data: post, error: pe } = await supabase
    .from("posts")
    .insert({
      user_id: input.userId,
      content: input.content.trim(),
      group_id: input.groupId ?? null,
    })
    .select()
    .single();
  if (pe) throw pe;

  const images: PostImage[] = [];
  if (input.imagePaths?.length) {
    const rows = input.imagePaths.map((storage_path, i) => ({
      post_id: post.id,
      storage_path,
      sort_order: i,
    }));
    const { data: imgs, error: ie } = await supabase
      .from("post_images")
      .insert(rows)
      .select();
    if (ie) throw ie;
    images.push(...(imgs as PostImage[]));
  }

  return { post: post as Post, images };
}

export async function deletePost(
  supabase: SupabaseClient,
  postId: string,
  userId: string,
) {
  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function uploadPostImages(
  supabase: SupabaseClient,
  userId: string,
  files: File[],
): Promise<string[]> {
  const paths: string[] = [];
  for (const file of files) {
    const ext = file.name.split(".").pop() || "jpg";
    const name = `${crypto.randomUUID()}.${ext}`;
    const path = `${userId}/${name}`;
    const { error } = await supabase.storage
      .from("post-images")
      .upload(path, file, { upsert: false });
    if (error) throw error;
    paths.push(path);
  }
  return paths;
}

export async function getLikedPostIds(
  supabase: SupabaseClient,
  userId: string,
  postIds: string[],
): Promise<Set<string>> {
  if (!postIds.length) return new Set();
  const { data, error } = await supabase
    .from("likes")
    .select("post_id")
    .eq("user_id", userId)
    .in("post_id", postIds);
  if (error) throw error;
  return new Set((data ?? []).map((r) => r.post_id as string));
}
