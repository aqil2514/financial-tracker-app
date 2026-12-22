import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

export function SectionCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex-1 text-lg font-extrabold">{title}</h2>
          {action}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}
