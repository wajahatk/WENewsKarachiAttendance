"use client";

import { formatDistance } from "@/lib/geolocation";
import { cn, initials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { WorkforceEntry } from "@/hooks/use-workforce-overview";

const STATUS_LABEL: Record<WorkforceEntry["status"], { label: string; variant: "success" | "destructive" | "default" | "secondary" | "warning" }> = {
  on_site: { label: "On site", variant: "success" },
  out_of_bounds: { label: "Out of bounds", variant: "destructive" },
  on_leave: { label: "On leave", variant: "default" },
  checked_out: { label: "Checked out", variant: "secondary" },
  not_checked_in: { label: "Not checked in", variant: "warning" },
};

export function LiveStatusGrid({ entries, loading }: { entries: WorkforceEntry[]; loading: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Workforce status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && entries.length === 0 && <p className="text-sm text-muted-foreground">No employees yet.</p>}
        <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {entries.map((e) => {
            const meta = STATUS_LABEL[e.status];
            return (
              <div key={e.profile.id} className="flex items-center gap-3 rounded-lg border p-2.5">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={e.profile.photo_url ?? undefined} />
                  <AvatarFallback>{initials(e.profile.full_name || e.profile.email)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.profile.full_name || e.profile.email}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {e.profile.department || "—"}
                    {e.live?.distance_m != null && e.status !== "checked_out" && e.status !== "not_checked_in"
                      ? ` · ${formatDistance(e.live.distance_m)} from office`
                      : ""}
                  </p>
                </div>
                <Badge variant={meta.variant} className={cn("shrink-0")}>
                  {meta.label}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
