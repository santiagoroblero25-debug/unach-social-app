import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConversationWithPeer, Message, Profile } from "@/types";

export async function getOrCreateDm(
  supabase: SupabaseClient,
  otherUserId: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("get_or_create_dm", {
    other_user_id: otherUserId,
  });
  if (error) throw error;
  return data as string;
}

export async function listConversations(
  supabase: SupabaseClient,
  currentUserId: string,
): Promise<ConversationWithPeer[]> {
  const { data: parts, error: e1 } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("user_id", currentUserId);
  if (e1) throw e1;
  const convIds = (parts ?? []).map((p) => p.conversation_id as string);
  if (!convIds.length) return [];

  const { data: allParts, error: e2 } = await supabase
    .from("conversation_participants")
    .select("conversation_id, user_id")
    .in("conversation_id", convIds);
  if (e2) throw e2;

  const peerByConv = new Map<string, string>();
  for (const row of allParts ?? []) {
    const cid = row.conversation_id as string;
    const uid = row.user_id as string;
    if (uid !== currentUserId) peerByConv.set(cid, uid);
  }

  const peerIds = Array.from(new Set(peerByConv.values()));
  const { data: profiles, error: e3 } = await supabase
    .from("users")
    .select("*")
    .in("id", peerIds);
  if (e3) throw e3;
  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id as string, p as Profile]),
  );

  const { data: convs, error: e4 } = await supabase
    .from("conversations")
    .select("*")
    .in("id", convIds)
    .order("updated_at", { ascending: false });
  if (e4) throw e4;

  const lastMessages = await Promise.all(
    convIds.map(async (cid) => {
      const { data: m } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", cid)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { cid, msg: m as Message | null };
    }),
  );
  const lastMap = new Map(lastMessages.map((x) => [x.cid, x.msg]));

  return (convs ?? []).map((c) => {
    const id = c.id as string;
    const peerId = peerByConv.get(id);
    const peer = peerId ? profileMap.get(peerId) : undefined;
    return {
      ...c,
      peer: peer ?? ({} as Profile),
      last_message: lastMap.get(id) ?? null,
    } as ConversationWithPeer;
  });
}

export async function listMessages(
  supabase: SupabaseClient,
  conversationId: string,
  opts?: { limit?: number; before?: string },
): Promise<Message[]> {
  const limit = Math.min(opts?.limit ?? 50, 100);
  let q = supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (opts?.before) {
    q = q.lt("created_at", opts.before);
  }
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as Message[];
  return rows.reverse();
}

export async function isConversationMember(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("conversation_participants")
    .select("user_id")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function sendMessage(
  supabase: SupabaseClient,
  input: { conversationId: string; senderId: string; content: string },
) {
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: input.conversationId,
      sender_id: input.senderId,
      content: input.content.trim(),
    })
    .select()
    .single();
  if (error) throw error;
  return data as Message;
}
