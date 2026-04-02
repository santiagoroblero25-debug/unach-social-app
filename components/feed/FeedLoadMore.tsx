"use client";

import { useCallback, useState, useTransition } from "react";
import type { PostWithAuthor } from "@/types";
import { PostCard } from "@/components/feed/PostCard";
import { Button } from "@/components/ui/Button";
import { loadMoreFeed } from "@/app/actions/feed";

const PAGE = 20;

type FeedLoadMoreProps = {
  currentUserId: string | null;
  nextOffset: number;
  initialHasMore: boolean;
  groupId?: string | null;
};

export function FeedLoadMore({
  currentUserId,
  nextOffset,
  initialHasMore,
  groupId = null,
}: FeedLoadMoreProps) {
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const [offset, setOffset] = useState(nextOffset);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [pending, startTransition] = useTransition();

  const load = useCallback(() => {
    startTransition(() => {
      void (async () => {
        const res = await loadMoreFeed(offset, groupId);
        setPosts((prev) => [...prev, ...res.posts]);
        setLiked((prev) => {
          const n = new Set(prev);
          for (const id of res.likedIds) n.add(id);
          return n;
        });
        setOffset((o) => o + PAGE);
        setHasMore(res.hasMore);
      })();
    });
  }, [groupId, offset]);

  return (
    <>
      {posts.map((p) => (
        <PostCard
          key={p.id}
          initial={p}
          currentUserId={currentUserId}
          initiallyLiked={liked.has(p.id)}
        />
      ))}
      {hasMore ? (
        <div className="flex justify-center border-b border-border py-md">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={load}
          >
            {pending ? "Cargando…" : "Cargar más"}
          </Button>
        </div>
      ) : null}
    </>
  );
}
