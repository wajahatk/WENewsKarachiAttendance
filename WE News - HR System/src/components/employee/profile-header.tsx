"use client";

import { differenceInSeconds } from "date-fns";
import { useEffect, useState } from "react";
import { initials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type AttendanceLog = Database["public"]["Tables"]["attendance_logs"]["Row"] | null;

const STATUS_STYLES: Record<string, { label: string; variant: "success" | "warning" | "secondary" | "default" }> = {
  checked_in: { label: "Checked In", variant: "success" },
  checked_out: { label: "Checked Out", variant: "secondary" },
  on_leave: { label: "On Leave", variant: "default" },
  not_started: { label: "Not Checked In", variant: "warning" },
};

function deriveStatus(today: AttendanceLog): keyof typeof STATUS_STYLES {
  if (!today) return "not_started";
  if (today.status === "on_leave") return "on_leave";
  if (today.check_in_time && !today.check_out_time) return "checked_in";
  if (today.check_in_time && today.check_out_time) return "checked_out";
  return "not_started";
}

export function ProfileHeader({ profile, today }: { profile: Profile | null; today: AttendanceLog }) {
  const status = deriveStatus(today);
  const styles = STATUS_STYLES[status];

  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <Avatar className="h-14 w-14">
          <AvatarImage src={profile?.photo_url ?? undefined} alt={profile?.full_name ?? ""} />
          <AvatarFallback className="text-lg">{initials(profile?.full_name || profile?.email || "?")}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{profile?.full_name || profile?.email}</p>
          <p className="truncate text-sm text-muted-foreground">
            {profile?.designation || "—"}
            {profile?.department ? ` · ${profile.department}` : ""}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={styles.variant}>{styles.label}</Badge>
          {status === "checked_in" && today?.check_in_time && <ShiftTimer since={today.check_in_time} />}
        </div>
      </CardContent>
    </Card>
  );
}

function ShiftTimer({ since }: { since: string }) {
  const [elapsed, setElapsed] = useState(() => differenceInSeconds(new Date(), new Date(since)));

  useEffect(() => {
    const interval = setInterval(() => setElapsed(differenceInSeconds(new Date(), new Date(since))), 1000);
    return () => clearInterval(interval);
  }, [since]);

  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;

  return (
    <span className="font-mono text-xs text-muted-foreground">
      {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}
