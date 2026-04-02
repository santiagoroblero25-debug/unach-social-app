"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export function SignOutButton() {
  const router = useRouter();
  const supabase = createClient();

  const onClick = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={onClick}>
      Salir
    </Button>
  );
}
