"use client";

import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/services/messages";
import type { Message, Profile } from "@/types";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/utils/cn";

type ChatWindowProps = {
  conversationId: string;
  currentUserId: string;
  peer: Profile;
  initialMessages: Message[];
};

export function ChatWindow({
  conversationId,
  currentUserId,
  peer,
  initialMessages,
}: ChatWindowProps) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const ch = supabase
      .channel(`msg-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [...prev, row].sort(
              (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime(),
            );
          });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [conversationId, supabase]);

  const submit = async () => {
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      const msg = await sendMessage(supabase, {
        conversationId,
        senderId: currentUserId,
        content: text,
      });
      setBody("");
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id)
          ? prev
          : [...prev, msg].sort(
              (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime(),
            ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[60dvh] flex-col">
      <div className="border-b border-border px-md py-sm">
        <p className="text-sm font-medium text-foreground">
          {peer.display_name ?? peer.username}
        </p>
        <p className="text-xs text-muted">@{peer.username}</p>
      </div>
      <div className="flex flex-1 flex-col gap-sm overflow-y-auto px-md py-md">
        {messages.map((m) => {
          const mine = m.sender_id === currentUserId;
          return (
            <div
              key={m.id}
              className={cn("flex", mine ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-lg border px-sm py-xs text-sm",
                  mine
                    ? "border-border bg-surface text-foreground"
                    : "border-border bg-background text-foreground",
                )}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                <time
                  className="mt-2xs block text-xs text-muted"
                  dateTime={m.created_at}
                >
                  {formatDistanceToNow(new Date(m.created_at), {
                    addSuffix: true,
                    locale: es,
                  })}
                </time>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <div className="border-t border-border px-md py-md">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Escribe un mensaje…"
          rows={2}
        />
        <div className="mt-sm flex justify-end">
          <Button
            type="button"
            size="sm"
            disabled={busy || !body.trim()}
            onClick={submit}
          >
            Enviar
          </Button>
        </div>
      </div>
    </div>
  );
}
