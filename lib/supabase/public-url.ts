import { getSupabaseUrl } from "@/lib/supabase/env";

export function getPostImagePublicUrl(storagePath: string): string {
  const base = getSupabaseUrl();
  return `${base}/storage/v1/object/public/post-images/${encodeURI(storagePath)}`;
}
