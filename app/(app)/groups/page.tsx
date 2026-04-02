import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listGroups } from "@/services/groups";
import { cn } from "@/lib/utils/cn";

export default async function GroupsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const groups = await listGroups(supabase);

  return (
    <div className="flex flex-col border-b border-border">
      <div className="flex items-center justify-between gap-sm border-b border-border px-md py-md">
        <h1 className="text-lg font-semibold text-foreground">Grupos</h1>
        <Link
          href="/groups/new"
          className={cn(
            "inline-flex min-h-10 items-center justify-center rounded-md border border-transparent px-sm py-xs text-sm font-medium",
            "bg-foreground text-background transition-colors hover:opacity-90",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
        >
          Nuevo grupo
        </Link>
      </div>
      <ul className="divide-y divide-border">
        {groups.length === 0 ? (
          <li className="px-md py-lg text-center text-sm text-muted">
            Aún no hay grupos. Crea el primero.
          </li>
        ) : (
          groups.map((g) => (
            <li key={g.id}>
              <Link
                href={`/groups/${g.id}`}
                className="block px-md py-md hover:bg-surface/50"
              >
                <p className="font-medium text-foreground">{g.name}</p>
                {g.description ? (
                  <p className="mt-xs line-clamp-2 text-sm text-muted">
                    {g.description}
                  </p>
                ) : null}
              </Link>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
