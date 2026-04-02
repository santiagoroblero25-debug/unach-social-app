"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Profile } from "@/types";
import { updateProfileAction } from "@/app/actions/profile";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";

type SettingsFormProps = {
  profile: Profile;
};

export function SettingsForm({ profile }: SettingsFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const action = async (formData: FormData) => {
    setError(null);
    setPending(true);
    const res = await updateProfileAction(formData);
    setPending(false);
    if ("error" in res && res.error) {
      setError(
        res.error === "username_short"
          ? "El usuario debe tener al menos 2 caracteres"
          : "No se pudo guardar. ¿Usuario duplicado?",
      );
      return;
    }
    router.refresh();
  };

  return (
    <form action={action} className="flex max-w-md flex-col gap-md">
      <Input
        name="username"
        label="Usuario"
        defaultValue={profile.username}
        required
        minLength={2}
      />
      <Input
        name="display_name"
        label="Nombre para mostrar"
        defaultValue={profile.display_name ?? ""}
      />
      <Textarea
        name="bio"
        label="Bio"
        rows={4}
        defaultValue={profile.bio ?? ""}
      />
      <Input
        name="avatar_url"
        type="url"
        label="URL del avatar (imagen pública)"
        defaultValue={profile.avatar_url ?? ""}
        placeholder="https://…"
      />
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  );
}
