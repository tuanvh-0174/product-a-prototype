import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string };

type FilterSelectProps = Omit<ComponentProps<"select">, "children"> & {
  options: readonly SelectOption[];
  /** First option with value "" (e.g. "Tất cả" or "Chọn …"). */
  placeholder?: string;
};

/** Native <select> styled like the shadcn inputs: keyboard and screen-reader friendly by default. */
export function FilterSelect({ options, placeholder, className, ...props }: FilterSelectProps) {
  return (
    <select
      className={cn(
        "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30",
        className,
      )}
      {...props}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
