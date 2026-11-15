import type { ReactNode } from "react";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = { title: string; action?: ReactNode; children: ReactNode };

/** One titled region of the lot detail / appraisal screens: a Card with an h2 and an optional header action. */
export function LotSectionCard({ title, action, children }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-base font-medium">{title}</h2>
        </CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
