"use client";

import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { addComment, deleteComment } from "@/services/comments";
import type { CommentWithAuthor } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/utils/cn";

type CommentItemProps = {
  comment: CommentWithAuthor;
  currentUserId: string | null;
  postId: string;
  depth?: number;
};

export function CommentItem({
  comment,
  currentUserId,
  postId,
  depth = 0,
}: CommentItemProps) {
  const router = useRouter();
  const supabase = createClient();
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const author = comment.author;

  const onDelete = async () => {
    if (!currentUserId || currentUserId !== comment.user_id) return;
    if (!confirm("¿Eliminar comentario?")) return;
    setBusy(true);
    try {
      await deleteComment(supabase, comment.id, currentUserId);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const onReply = async () => {
    if (!currentUserId || !reply.trim()) return;
    setBusy(true);
    try {
      await addComment(supabase, {
        postId,
        userId: currentUserId,
        content: reply,
        parentId: comment.id,
      });
      setReply("");
      setReplyOpen(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn(
        "border-l border-border pl-sm",
        depth === 0 && "border-l-0 pl-0",
      )}
    >
      <div className="flex gap-xs py-sm">
        <Avatar
          src={author.avatar_url}
          alt={author.display_name ?? author.username}
          href={`/profile/${author.username}`}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2xs text-xs text-muted">
            <Link
              href={`/profile/${author.username}`}
              className="font-semibold text-foreground hover:underline"
            >
              @{author.username}
            </Link>
            <time dateTime={comment.created_at}>
              {formatDistanceToNow(new Date(comment.created_at), {
                addSuffix: true,
                locale: es,
              })}
            </time>
          </div>
          <p className="mt-2xs whitespace-pre-wrap text-sm text-foreground">
            {comment.content}
          </p>
          <div className="mt-xs flex flex-wrap gap-xs">
            {currentUserId ? (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setReplyOpen((v) => !v)}
              >
                Responder
              </Button>
            ) : null}
            {currentUserId === comment.user_id ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-danger"
                type="button"
                disabled={busy}
                onClick={onDelete}
              >
                Eliminar
              </Button>
            ) : null}
          </div>
          {replyOpen ? (
            <div className="mt-sm flex flex-col gap-xs">
              <Textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Escribe una respuesta…"
                rows={3}
              />
              <Button
                size="sm"
                type="button"
                disabled={busy || !reply.trim()}
                onClick={onReply}
              >
                Enviar respuesta
              </Button>
            </div>
          ) : null}
        </div>
      </div>
      {comment.replies?.length ? (
        <div className="ml-md space-y-0 border-l border-border pl-sm">
          {comment.replies.map((r) => (
            <CommentItem
              key={r.id}
              comment={r}
              currentUserId={currentUserId}
              postId={postId}
              depth={depth + 1}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
