"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { removeMember } from "@/services/groups";
import type { GroupMember, Profile } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";

type Row = GroupMember & { profile: Profile };

type GroupMembersProps = {
  groupId: string;
  currentUserId: string;
  members: Row[];
};

export function GroupMembers({
  groupId,
  currentUserId,
  members,
}: GroupMembersProps) {
  const router = useRouter();
  const supabase = createClient();
  const [busy, setBusy] = useState<string | null>(null);

  const me = members.find((m) => m.user_id === currentUserId);
  const isAdmin = me?.role === "admin";

  const onRemove = async (targetId: string) => {
    if (!isAdmin || targetId === currentUserId) return;
    if (!confirm("¿Quitar a este miembro?")) return;
    setBusy(targetId);
    try {
      await removeMember(supabase, groupId, targetId, currentUserId);
      router.refresh();
    } catch {
      /* RLS */
    } finally {
      setBusy(null);
    }
  };

  return (
    <ul className="divide-y divide-border border-t border-border">
      {members.map((m) => (
        <li
          key={m.user_id}
          className="flex items-center justify-between gap-sm px-md py-sm"
        >
          <div className="flex min-w-0 items-center gap-sm">
            <Avatar
              src={m.profile.avatar_url}
              alt={m.profile.display_name ?? m.profile.username}
              href={`/profile/${m.profile.username}`}
              size="sm"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {m.profile.display_name ?? m.profile.username}
              </p>
              <p className="text-xs text-muted">
                @{m.profile.username} · {m.role}
              </p>
            </div>
          </div>
          {isAdmin && m.user_id !== currentUserId ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={busy === m.user_id}
              onClick={() => onRemove(m.user_id)}
            >
              Quitar
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
