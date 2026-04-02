"use server";

import { createClient } from "@/lib/supabase/server";
import { getLikedPostIds, listGlobalFeed, listGroupFeed } from "@/services/posts";
import type { PostWithAuthor } from "@/types";

export async function loadMoreFeed(
  offset: number,
  groupId: string | null,
): Promise<{
  posts: PostWithAuthor[];
  hasMore: boolean;
  likedIds: string[];
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = 20;
  const { posts, hasMore } = groupId
    ? await listGroupFeed(supabase, groupId, { limit, offset })
    : await listGlobalFeed(supabase, { limit, offset });
  const ids = posts.map((p) => p.id);
  const liked = user
    ? await getLikedPostIds(supabase, user.id, ids)
    : new Set<string>();
  return {
    posts,
    hasMore,
    likedIds: Array.from(liked),
  };
}
