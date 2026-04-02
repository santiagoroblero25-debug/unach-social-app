import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfileById } from "@/services/users";
import { SettingsForm } from "@/components/profile/SettingsForm";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await getProfileById(supabase, user.id);
  if (!profile) redirect("/login");

  return (
    <div className="border-b border-border px-md py-lg">
      <h1 className="text-lg font-semibold text-foreground">Perfil</h1>
      <p className="mt-xs text-sm text-muted">
        Actualiza tu nombre, bio y avatar (URL pública).
      </p>
      <div className="mt-lg">
        <SettingsForm profile={profile} />
      </div>
    </div>
  );
}
