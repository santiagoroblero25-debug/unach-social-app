"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { joinGroup, leaveGroup } from "@/services/groups";
import { Button } from "@/components/ui/Button";

type GroupJoinButtonProps = {
  groupId: string;
  userId: string;
  isMember: boolean;
};

export function GroupJoinButton({
  groupId,
  userId,
  isMember,
}: GroupJoinButtonProps) {
  const router = useRouter();
  const supabase = createClient();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      if (isMember) {
        await leaveGroup(supabase, groupId, userId);
      } else {
        await joinGroup(supabase, groupId, userId);
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      variant={isMember ? "secondary" : "primary"}
      disabled={busy}
      onClick={toggle}
    >
      {busy ? "…" : isMember ? "Salir del grupo" : "Unirse"}
    </Button>
  );
}
