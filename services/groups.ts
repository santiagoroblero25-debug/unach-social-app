import type { SupabaseClient } from "@supabase/supabase-js";
import type { Group, GroupMember, Profile } from "@/types";

export async function listGroups(supabase: SupabaseClient): Promise<Group[]> {
  const { data, error } = await supabase
    .from("groups")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Group[];
}

export async function getGroup(
  supabase: SupabaseClient,
  groupId: string,
): Promise<Group | null> {
  const { data, error } = await supabase
    .from("groups")
    .select("*")
    .eq("id", groupId)
    .maybeSingle();
  if (error) throw error;
  return data as Group | null;
}

export async function createGroup(
  supabase: SupabaseClient,
  input: { name: string; description?: string; createdBy: string },
): Promise<Group> {
  const { data: g, error: e1 } = await supabase
    .from("groups")
    .insert({
      name: input.name.trim(),
      description: input.description?.trim() || null,
      created_by: input.createdBy,
    })
    .select()
    .single();
  if (e1) throw e1;
  const group = g as Group;
  const { error: e2 } = await supabase.from("group_members").insert({
    group_id: group.id,
    user_id: input.createdBy,
    role: "admin",
  });
  if (e2) throw e2;
  return group;
}

export async function joinGroup(
  supabase: SupabaseClient,
  groupId: string,
  userId: string,
) {
  const { error } = await supabase.from("group_members").insert({
    group_id: groupId,
    user_id: userId,
    role: "member",
  });
  if (error) throw error;
}

export async function leaveGroup(
  supabase: SupabaseClient,
  groupId: string,
  userId: string,
) {
  const { error } = await supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function isGroupMember(
  supabase: SupabaseClient,
  groupId: string,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("group_members")
    .select("user_id")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function listGroupMembers(
  supabase: SupabaseClient,
  groupId: string,
): Promise<(GroupMember & { profile: Profile })[]> {
  const { data, error } = await supabase
    .from("group_members")
    .select(
      "group_id, user_id, role, joined_at, profile:users!inner (id, username, display_name, avatar_url, bio, created_at)",
    )
    .eq("group_id", groupId)
    .order("joined_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as (GroupMember & { profile: Profile })[];
}

export async function removeMember(
  supabase: SupabaseClient,
  groupId: string,
  targetUserId: string,
  actorUserId: string,
) {
  const { data: gm } = await supabase
    .from("group_members")
    .select("role")
    .eq("group_id", groupId)
    .eq("user_id", actorUserId)
    .maybeSingle();
  if (!gm || (gm as { role: string }).role !== "admin") {
    throw new Error("not_allowed");
  }
  const { error } = await supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", targetUserId);
  if (error) throw error;
}
