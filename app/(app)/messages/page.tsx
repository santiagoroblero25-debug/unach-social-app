import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listConversations } from "@/services/messages";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils/cn";

export default async function MessagesIndexPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const convs = await listConversations(supabase, user.id);

  return (
    <div className="flex flex-col border-b border-border">
      <div className="flex items-center justify-between gap-sm border-b border-border px-md py-md">
        <h1 className="text-lg font-semibold text-foreground">Mensajes</h1>
        <Link
          href="/messages/new"
          className={cn(
            "inline-flex min-h-10 items-center justify-center rounded-md border border-transparent px-sm py-xs text-sm font-medium",
            "bg-foreground text-background hover:opacity-90",
          )}
        >
          Nuevo
        </Link>
      </div>
      <ul className="divide-y divide-border">
        {convs.length === 0 ? (
          <li className="px-md py-lg text-center text-sm text-muted">
            No hay conversaciones. Inicia una nueva.
          </li>
        ) : (
          convs.map((c) => (
            <li key={c.id}>
              <Link
                href={`/messages/${c.id}`}
                className="flex items-center gap-sm px-md py-md hover:bg-surface/50"
              >
                <Avatar
                  src={c.peer.avatar_url}
                  alt={c.peer.display_name ?? c.peer.username}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {c.peer.display_name ?? c.peer.username}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {c.last_message?.content ?? "Sin mensajes aún"}
                  </p>
                </div>
                <time className="shrink-0 text-xs text-muted" dateTime={c.updated_at}>
                  {formatDistanceToNow(new Date(c.updated_at), {
                    addSuffix: true,
                    locale: es,
                  })}
                </time>
              </Link>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
