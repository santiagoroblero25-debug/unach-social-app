export const dynamic = "force-dynamic";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-md py-xl">
      <div className="w-full max-w-feed rounded-lg border border-border bg-surface p-lg">
        {children}
      </div>
    </div>
  );
}
