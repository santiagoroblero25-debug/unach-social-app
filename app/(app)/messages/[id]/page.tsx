import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  isConversationMember,
  listMessages,
} from "@/services/messages";
import { getProfileById } from "@/services/users";
import { ChatWindow } from "@/components/messages/ChatWindow";

type PageProps = { params: Promise<{ id: string }> };

export default async function ConversationPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const ok = await isConversationMember(supabase, id, user.id);
  if (!ok) notFound();

  const { data: parts } = await supabase
    .from("conversation_participants")
    .select("user_id")
    .eq("conversation_id", id);
  const peerId = (parts ?? []).map((p) => p.user_id as string).find((uid) => uid !== user.id);
  if (!peerId) notFound();

  const peer = await getProfileById(supabase, peerId);
  if (!peer) notFound();

  const initialMessages = await listMessages(supabase, id, { limit: 80 });

  return (
    <ChatWindow
      conversationId={id}
      currentUserId={user.id}
      peer={peer}
      initialMessages={initialMessages}
    />
  );
}
