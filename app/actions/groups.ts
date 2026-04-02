"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createGroup } from "@/services/groups";

export async function createGroupAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (name.length < 2) {
    redirect("/groups/new?error=name");
  }

  const g = await createGroup(supabase, {
    name,
    description: description || undefined,
    createdBy: user.id,
  });
  redirect(`/groups/${g.id}`);
}
