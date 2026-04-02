import { createClient } from "@/lib/supabase/server";
import { startDmAction } from "@/app/actions/messages";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type PageProps = { searchParams: Promise<{ error?: string }> };

export default async function NewMessagePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const err =
    sp.error === "user"
      ? "Usuario no encontrado."
      : sp.error === "username"
        ? "Usuario inválido."
        : null;

  return (
    <div className="border-b border-border px-md py-lg">
      <h1 className="text-lg font-semibold text-foreground">Nuevo mensaje</h1>
      <p className="mt-xs text-sm text-muted">
        Escribe el nombre de usuario (sin @) de tu compañero UNACH.
      </p>
      <form action={startDmAction} className="mt-lg flex max-w-md flex-col gap-md">
        <Input name="username" label="Usuario" required placeholder="juan.perez" />
        {err ? (
          <p className="text-sm text-danger" role="alert">
            {err}
          </p>
        ) : null}
        <Button type="submit">Abrir conversación</Button>
      </form>
    </div>
  );
}
