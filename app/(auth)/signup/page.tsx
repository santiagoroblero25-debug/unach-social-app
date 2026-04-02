"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isUnachEmail } from "@/lib/validation/email";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const em = email.trim().toLowerCase();
    if (!isUnachEmail(em)) {
      setError("Solo se permiten correos del dominio @unach.mx");
      return;
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    setPending(true);
    const check = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: em }),
    });
    if (!check.ok) {
      setPending(false);
      setError("Solo se permiten correos del dominio @unach.mx");
      return;
    }
    const supabase = createClient();
    const { error: err } = await supabase.auth.signUp({
      email: em,
      password,
    });
    setPending(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.replace("/");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-lg">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Crear cuenta</h1>
        <p className="mt-xs text-sm text-muted">
          Registro exclusivo para{" "}
          <span className="text-foreground">@unach.mx</span>
        </p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-md">
        <Input
          name="email"
          type="email"
          autoComplete="email"
          label="Correo institucional"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          label="Contraseña (mín. 8 caracteres)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Creando…" : "Registrarme"}
        </Button>
      </form>
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="text-foreground underline">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
