"use client";

import { AlertTriangle, Clock, TrendingUp, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { WorkforceEntry } from "@/hooks/use-workforce-overview";

export function MetricsCards({ entries }: { entries: WorkforceEntry[] }) {
  const total = entries.length;
  const onSite = entries.filter((e) => e.status === "on_site").length;
  const outOfBounds = entries.filter((e) => e.status === "out_of_bounds").length;
  const onLeave = entries.filter((e) => e.status === "on_leave").length;
  const late = entries.filter((e) => e.today?.status === "late").length;

  const cards = [
    { label: "On site now", value: onSite, icon: Users, tone: "text-success" },
    { label: "Out of bounds", value: outOfBounds, icon: AlertTriangle, tone: "text-destructive" },
    { label: "Late arrivals today", value: late, icon: Clock, tone: "text-warning" },
    { label: "On leave today", value: onLeave, icon: TrendingUp, tone: "text-primary" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, tone }) => (
        <Card key={label}>
          <CardContent className="flex items-center gap-3 p-4">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-muted ${tone}`}>
              <Icon className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xl font-bold leading-none">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
      <Card className="col-span-2 md:col-span-4">
        <CardContent className="p-4 text-xs text-muted-foreground">
          {total} active employee{total === 1 ? "" : "s"} tracked · updates live
        </CardContent>
      </Card>
    </div>
  );
}
