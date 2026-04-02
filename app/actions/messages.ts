"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrCreateDm } from "@/services/messages";
import { getProfileByUsername } from "@/services/users";

export async function startDmAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const username = String(formData.get("username") ?? "").trim().replace(/^@/, "");
  if (username.length < 2) {
    redirect("/messages/new?error=username");
  }

  const peer = await getProfileByUsername(supabase, username);
  if (!peer || peer.id === user.id) {
    redirect("/messages/new?error=user");
  }

  const convId = await getOrCreateDm(supabase, peer.id);
  redirect(`/messages/${convId}`);
}
