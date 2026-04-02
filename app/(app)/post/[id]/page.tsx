import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLikedPostIds, getPostById } from "@/services/posts";
import { listCommentsForPost } from "@/services/comments";
import { CommentsSection } from "@/components/comments/CommentsSection";
import { PostCard } from "@/components/feed/PostCard";

type PageProps = { params: Promise<{ id: string }> };

export default async function PostPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const post = await getPostById(supabase, id);
  if (!post) notFound();

  const liked = await getLikedPostIds(supabase, user.id, [post.id]);
  const flat = await listCommentsForPost(supabase, id);

  return (
    <div className="flex flex-col">
      <PostCard
        initial={post}
        currentUserId={user.id}
        initiallyLiked={liked.has(post.id)}
      />
      <CommentsSection
        postId={id}
        currentUserId={user.id}
        initialComments={flat}
      />
    </div>
  );
}
