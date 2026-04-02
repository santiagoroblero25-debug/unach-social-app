import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLikedPostIds, listUserPosts } from "@/services/posts";
import { getProfileByUsername } from "@/services/users";
import { Avatar } from "@/components/ui/Avatar";
import { PostCard } from "@/components/feed/PostCard";

const PAGE = 20;

type PageProps = { params: Promise<{ username: string }> };

export default async function ProfilePage({ params }: PageProps) {
  const { username } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const profile = await getProfileByUsername(supabase, username);
  if (!profile) notFound();

  const { posts, hasMore } = await listUserPosts(supabase, profile.id, {
    limit: PAGE,
    offset: 0,
  });
  const ids = posts.map((p) => p.id);
  const liked = await getLikedPostIds(supabase, user.id, ids);

  return (
    <div className="flex flex-col">
      <div className="flex gap-md border-b border-border px-md py-lg">
        <Avatar
          src={profile.avatar_url}
          alt={profile.display_name ?? profile.username}
          size="lg"
        />
        <div>
          <h1 className="text-lg font-semibold text-foreground">
            {profile.display_name ?? profile.username}
          </h1>
          <p className="text-sm text-muted">@{profile.username}</p>
          {profile.bio ? (
            <p className="mt-sm text-sm text-foreground">{profile.bio}</p>
          ) : null}
        </div>
      </div>
      {posts.map((p) => (
        <PostCard
          key={p.id}
          initial={p}
          currentUserId={user.id}
          initiallyLiked={liked.has(p.id)}
        />
      ))}
      {hasMore ? (
        <p className="px-md py-md text-center text-sm text-muted">
          Paginación adicional: usa el feed global para ver más contenido.
        </p>
      ) : null}
    </div>
  );
}
