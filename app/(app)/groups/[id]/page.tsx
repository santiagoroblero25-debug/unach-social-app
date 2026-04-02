import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLikedPostIds, listGroupFeed } from "@/services/posts";
import {
  getGroup,
  isGroupMember,
  listGroupMembers,
} from "@/services/groups";
import { CreatePostForm } from "@/components/feed/CreatePostForm";
import { FeedLoadMore } from "@/components/feed/FeedLoadMore";
import { PostCard } from "@/components/feed/PostCard";
import { GroupJoinButton } from "@/components/groups/GroupJoinButton";
import { GroupMembers } from "@/components/groups/GroupMembers";

const PAGE = 20;

type PageProps = { params: Promise<{ id: string }> };

export default async function GroupDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const group = await getGroup(supabase, id);
  if (!group) notFound();

  const member = await isGroupMember(supabase, id, user.id);
  const members = await listGroupMembers(supabase, id);
  const { posts, hasMore } = await listGroupFeed(supabase, id, {
    limit: PAGE,
    offset: 0,
  });
  const ids = posts.map((p) => p.id);
  const liked = await getLikedPostIds(supabase, user.id, ids);

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-md py-md">
        <div className="flex flex-wrap items-start justify-between gap-sm">
          <div>
            <h1 className="text-lg font-semibold text-foreground">{group.name}</h1>
            {group.description ? (
              <p className="mt-xs text-sm text-muted">{group.description}</p>
            ) : null}
          </div>
          <GroupJoinButton
            groupId={id}
            userId={user.id}
            isMember={member}
          />
        </div>
      </div>
      {member ? (
        <CreatePostForm userId={user.id} groupId={id} />
      ) : (
        <p className="border-b border-border px-md py-md text-sm text-muted">
          Únete al grupo para publicar y ver el feed completo.
        </p>
      )}
      {member
        ? posts.map((p) => (
            <PostCard
              key={p.id}
              initial={p}
              currentUserId={user.id}
              initiallyLiked={liked.has(p.id)}
            />
          ))
        : null}
      {member && hasMore ? (
        <FeedLoadMore
          currentUserId={user.id}
          nextOffset={PAGE}
          initialHasMore={hasMore}
          groupId={id}
        />
      ) : null}
      <div className="border-t border-border px-md py-sm">
        <h2 className="text-sm font-semibold text-foreground">Miembros</h2>
      </div>
      <GroupMembers
        groupId={id}
        currentUserId={user.id}
        members={members}
      />
    </div>
  );
}
