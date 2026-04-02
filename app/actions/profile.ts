"use server";

import { createClient } from "@/lib/supabase/server";
import { updateProfile } from "@/services/users";

export async function updateProfileAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "no_session" };

  const username = String(formData.get("username") ?? "").trim();
  const display_name = String(formData.get("display_name") ?? "").trim() || null;
  const bio = String(formData.get("bio") ?? "").trim() || null;
  const avatar_url = String(formData.get("avatar_url") ?? "").trim() || null;

  if (username.length < 2) {
    return { error: "username_short" };
  }

  try {
    await updateProfile(supabase, user.id, {
      username,
      display_name,
      bio,
      avatar_url,
    });
  } catch {
    return { error: "update_failed" };
  }
  return { ok: true };
}
