import { FishIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Logo square + app name + tagline. Presentational: callers pass the localized strings. */
export function ProductMark({
  name,
  tagline,
  className,
  textClassName,
}: {
  name: string;
  tagline: string;
  className?: string;
  /** Extra classes for the text block (the sidebar hides it in icon mode). */
  textClassName?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <FishIcon className="size-4" aria-hidden />
      </span>
      <span className={cn("flex min-w-0 flex-col text-left", textClassName)}>
        <span className="truncate text-sm font-semibold leading-5">{name}</span>
        <span className="truncate text-xs leading-4 text-muted-foreground">{tagline}</span>
      </span>
    </span>
  );
}
