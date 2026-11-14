import { Badge } from "@/components/ui/badge";

/** "Mock" label for features that only look real in the prototype (scope §2). */
export function MockBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" className={className}>
      Mock
    </Badge>
  );
}
