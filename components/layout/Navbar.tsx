import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "@/components/ui/Avatar";
import { SignOutButton } from "@/components/layout/SignOutButton";
import { getProfileById } from "@/services/users";

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const profile = user ? await getProfileById(supabase, user.id) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-feed items-center justify-between gap-sm px-md py-sm">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          UNACH
        </Link>
        <nav className="flex items-center gap-xs text-sm text-muted">
          {user ? (
            <>
              <Link
                href="/"
                className="rounded-md px-xs py-2xs text-foreground hover:bg-surface"
              >
                Inicio
              </Link>
              <Link
                href="/groups"
                className="rounded-md px-xs py-2xs hover:bg-surface hover:text-foreground"
              >
                Grupos
              </Link>
              <Link
                href="/messages"
                className="rounded-md px-xs py-2xs hover:bg-surface hover:text-foreground"
              >
                Mensajes
              </Link>
              <Link
                href="/settings"
                className="rounded-md px-xs py-2xs hover:bg-surface hover:text-foreground"
              >
                Ajustes
              </Link>
              {profile ? (
                <Link
                  href={`/profile/${profile.username}`}
                  className="flex items-center gap-2xs"
                >
                  <Avatar
                    src={profile.avatar_url}
                    alt={profile.display_name ?? profile.username}
                    size="sm"
                  />
                </Link>
              ) : null}
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-xs py-2xs hover:bg-surface hover:text-foreground"
              >
                Entrar
              </Link>
              <Link
                href="/signup"
                className="rounded-md px-xs py-2xs text-foreground hover:bg-surface"
              >
                Registro
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
