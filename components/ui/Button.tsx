import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className, variant = "primary", size = "md", disabled, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-sans font-medium transition-colors",
          "rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-40",
          variant === "primary" &&
            "bg-foreground text-background border-transparent hover:opacity-90",
          variant === "secondary" &&
            "bg-surface text-foreground border-border hover:bg-border/40",
          variant === "ghost" &&
            "bg-transparent border-transparent text-foreground hover:bg-surface",
          variant === "danger" &&
            "bg-danger/20 text-danger border-danger/40 hover:bg-danger/30",
          size === "sm" && "text-xs px-2xs py-2xs min-h-8",
          size === "md" && "text-sm px-sm py-xs min-h-10",
          size === "lg" && "text-base px-md py-sm min-h-12",
          className,
        )}
        {...props}
      />
    );
  },
);
