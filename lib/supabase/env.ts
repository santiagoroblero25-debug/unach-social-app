/**
 * Build-time fallbacks allow `next build` without .env.local.
 * Replace with real values in production via NEXT_PUBLIC_SUPABASE_*.
 */
const PLACEHOLDER_URL = "https://placeholder.supabase.co";
const PLACEHOLDER_ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NDM2MjE5OTksImV4cCI6MTk1OTE5OTk5OX0.dcgZ0qk3aWy8jFqOsgAck4phKj0A";

export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? PLACEHOLDER_URL;
}

export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? PLACEHOLDER_ANON;
}
