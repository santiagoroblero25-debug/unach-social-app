import { createClient } from "@/lib/supabase/server";
import { getLikedPostIds, listGlobalFeed } from "@/services/posts";
import { CreatePostForm } from "@/components/feed/CreatePostForm";
import { FeedLoadMore } from "@/components/feed/FeedLoadMore";
import { PostCard } from "@/components/feed/PostCard";

const PAGE = 20;

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { posts, hasMore } = await listGlobalFeed(supabase, {
    limit: PAGE,
    offset: 0,
  });
  const ids = posts.map((p) => p.id);
  const liked = await getLikedPostIds(supabase, user.id, ids);

  return (
    <>
      <CreatePostForm userId={user.id} />
      {posts.map((p) => (
        <PostCard
          key={p.id}
          initial={p}
          currentUserId={user.id}
          initiallyLiked={liked.has(p.id)}
        />
      ))}
      {hasMore ? (
        <FeedLoadMore
          currentUserId={user.id}
          nextOffset={PAGE}
          initialHasMore={hasMore}
        />
      ) : null}
    </>
  );
}
