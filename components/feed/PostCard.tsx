"use client";

import Link from "next/link";
import Image from "next/image";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getPostImagePublicUrl } from "@/lib/supabase/public-url";
import { toggleLike } from "@/services/likes";
import { deletePost } from "@/services/posts";
import type { PostWithAuthor } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

type PostCardProps = {
  initial: PostWithAuthor;
  currentUserId: string | null;
  initiallyLiked?: boolean;
};

export function PostCard({
  initial,
  currentUserId,
  initiallyLiked = false,
}: PostCardProps) {
  const router = useRouter();
  const [post, setPost] = useState(initial);
  const [liked, setLiked] = useState(initiallyLiked);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPost(initial);
  }, [initial]);

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const ch = supabase
      .channel(`post-${post.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "posts",
          filter: `id=eq.${post.id}`,
        },
        (payload) => {
          const row = payload.new as { likes_count?: number; comments_count?: number };
          setPost((p) => ({
            ...p,
            likes_count: row.likes_count ?? p.likes_count,
            comments_count: row.comments_count ?? p.comments_count,
          }));
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [post.id, supabase]);

  const onLike = useCallback(async () => {
    if (!currentUserId || pending) return;
    setPending(true);
    const prevLiked = liked;
    const delta = prevLiked ? -1 : 1;
    setLiked(!prevLiked);
    setPost((p) => ({
      ...p,
      likes_count: Math.max(0, p.likes_count + delta),
    }));
    try {
      const next = await toggleLike(supabase, currentUserId, post.id, prevLiked);
      setLiked(next);
    } catch {
      setLiked(prevLiked);
      setPost((p) => ({
        ...p,
        likes_count: Math.max(0, p.likes_count - delta),
      }));
    } finally {
      setPending(false);
    }
  }, [currentUserId, pending, liked, post.id, supabase]);

  const onDelete = useCallback(async () => {
    if (!currentUserId || currentUserId !== post.user_id) return;
    if (!confirm("¿Eliminar esta publicación?")) return;
    setPending(true);
    try {
      await deletePost(supabase, post.id, currentUserId);
      router.refresh();
    } finally {
      setPending(false);
    }
  }, [currentUserId, post.id, post.user_id, router, supabase]);

  const author = post.author;
  const images = post.images ?? [];

  return (
    <article
      className={cn(
        "border-b border-border px-md py-md transition-colors",
        "hover:bg-surface/40",
      )}
    >
      <div className="flex gap-sm">
        <Avatar
          src={author.avatar_url}
          alt={author.display_name ?? author.username}
          href={`/profile/${author.username}`}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2xs text-sm">
            <Link
              href={`/profile/${author.username}`}
              className="font-semibold text-foreground hover:underline"
            >
              {author.display_name ?? author.username}
            </Link>
            <span className="text-muted">@{author.username}</span>
            <span className="text-muted">·</span>
            <time
              className="text-muted"
              dateTime={post.created_at}
              title={post.created_at}
            >
              {formatDistanceToNow(new Date(post.created_at), {
                addSuffix: true,
                locale: es,
              })}
            </time>
          </div>
          {post.content ? (
            <p className="mt-xs whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {post.content}
            </p>
          ) : null}
          {images.length > 0 ? (
            <div
              className={cn(
                "mt-sm grid gap-2xs overflow-hidden rounded-md border border-border",
                images.length === 1 ? "grid-cols-1" : "grid-cols-2",
              )}
            >
              {images.map((img) => (
                <div key={img.id} className="relative aspect-square bg-surface">
                  <Image
                    src={getPostImagePublicUrl(img.storage_path)}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="(max-width: 36rem) 100vw, 36rem"
                  />
                </div>
              ))}
            </div>
          ) : null}
          <div className="mt-sm flex flex-wrap items-center gap-sm text-sm text-muted">
            <Button
              variant="ghost"
              size="sm"
              className={cn(liked && "text-foreground")}
              disabled={!currentUserId || pending}
              onClick={onLike}
              type="button"
            >
              {liked ? "♥" : "♡"} {post.likes_count}
            </Button>
            <Link
              href={`/post/${post.id}`}
              className="rounded-md px-2xs py-2xs hover:bg-surface hover:text-foreground"
            >
              Comentarios {post.comments_count}
            </Link>
            {currentUserId === post.user_id ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-danger"
                onClick={onDelete}
                disabled={pending}
                type="button"
              >
                Eliminar
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
