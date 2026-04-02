"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { nestComments } from "@/services/comments";
import type { CommentWithAuthor } from "@/types";
import { CommentItem } from "@/components/comments/CommentItem";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { addComment } from "@/services/comments";

type CommentsSectionProps = {
  postId: string;
  currentUserId: string | null;
  initialComments: CommentWithAuthor[];
};

export function CommentsSection({
  postId,
  currentUserId,
  initialComments,
}: CommentsSectionProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);

  useEffect(() => {
    const ch = supabase
      .channel(`comments-${postId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
          filter: `post_id=eq.${postId}`,
        },
        () => {
          router.refresh();
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [postId, router, supabase]);

  const tree = nestComments(comments);

  const submit = async () => {
    if (!currentUserId || !body.trim()) return;
    setBusy(true);
    try {
      await addComment(supabase, {
        postId,
        userId: currentUserId,
        content: body,
      });
      setBody("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border-t border-border">
      <h3 className="px-md py-sm text-sm font-semibold text-foreground">
        Comentarios
      </h3>
      {currentUserId ? (
        <div className="border-b border-border px-md py-sm">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Escribe un comentario…"
            rows={3}
          />
          <div className="mt-sm flex justify-end">
            <Button
              type="button"
              size="sm"
              disabled={busy || !body.trim()}
              onClick={submit}
            >
              Publicar
            </Button>
          </div>
        </div>
      ) : null}
      <div className="divide-y divide-border">
        {tree.map((c) => (
          <div key={c.id} className="px-md">
            <CommentItem
              comment={c}
              currentUserId={currentUserId}
              postId={postId}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
