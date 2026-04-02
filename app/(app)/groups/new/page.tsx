import { createGroupAction } from "@/app/actions/groups";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";

export default function NewGroupPage() {
  return (
    <div className="border-b border-border px-md py-lg">
      <h1 className="text-lg font-semibold text-foreground">Nuevo grupo</h1>
      <form action={createGroupAction} className="mt-lg flex max-w-md flex-col gap-md">
        <Input name="name" label="Nombre" required minLength={2} />
        <Textarea name="description" label="Descripción" rows={4} />
        <Button type="submit">Crear grupo</Button>
      </form>
    </div>
  );
}
