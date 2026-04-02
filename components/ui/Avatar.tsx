import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export type AvatarProps = {
  src?: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
};

const sizeClass = {
  sm: "h-8 w-8 min-h-8 min-w-8",
  md: "h-10 w-10 min-h-10 min-w-10",
  lg: "h-14 w-14 min-h-14 min-w-14",
};

const imgSize = { sm: 32, md: 40, lg: 56 };

export function Avatar({
  src,
  alt,
  size = "md",
  href,
  className,
}: AvatarProps) {
  const px = imgSize[size];
  const inner = (
    <span
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full border border-border bg-surface",
        sizeClass[size],
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={px}
          height={px}
          className="object-cover"
          unoptimized={src.startsWith("data:")}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-xs font-medium text-muted">
          {alt.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="shrink-0">
        {inner}
      </Link>
    );
  }
  return inner;
}
