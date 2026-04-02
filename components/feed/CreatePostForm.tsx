"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createPost, uploadPostImages } from "@/services/posts";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

type CreatePostFormProps = {
  userId: string;
  groupId?: string | null;
};

export function CreatePostForm({ userId, groupId = null }: CreatePostFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const text = content.trim();
    if (!text && files.length === 0) return;
    setBusy(true);
    try {
      let paths: string[] = [];
      if (files.length) {
        paths = await uploadPostImages(supabase, userId, files);
      }
      await createPost(supabase, {
        userId,
        content: text,
        groupId,
        imagePaths: paths,
      });
      setContent("");
      setFiles([]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-b border-border px-md py-md">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={
          groupId ? "Publica en el grupo…" : "¿Qué está pasando?"
        }
        rows={4}
      />
      <div className="mt-sm flex flex-wrap items-center justify-between gap-sm">
        <label className="text-xs text-muted">
          <span className="sr-only">Imágenes</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="text-xs file:mr-xs file:rounded-md file:border file:border-border file:bg-surface file:px-xs file:py-2xs"
            onChange={(e) =>
              setFiles(e.target.files ? Array.from(e.target.files) : [])
            }
          />
        </label>
        <Button
          type="button"
          size="sm"
          disabled={busy || (!content.trim() && files.length === 0)}
          onClick={submit}
        >
          Publicar
        </Button>
      </div>
    </div>
  );
}
