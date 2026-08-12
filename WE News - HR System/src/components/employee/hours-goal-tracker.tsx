"use client";

import { useEffect, useState } from "react";
import { differenceInSeconds } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import type { Database } from "@/types/database.types";

type AttendanceLog = Database["public"]["Tables"]["attendance_logs"]["Row"] | null;

const REQUIRED_HOURS = 8;
const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function HoursGoalTracker({ today }: { today: AttendanceLog }) {
  const [elapsedHours, setElapsedHours] = useState(0);

  useEffect(() => {
    if (!today?.check_in_time) {
      setElapsedHours(today?.total_hours ?? 0);
      return;
    }
    const end = today.check_out_time ? new Date(today.check_out_time) : null;

    function tick() {
      const seconds = differenceInSeconds(end ?? new Date(), new Date(today!.check_in_time!));
      setElapsedHours(Math.max(seconds / 3600, 0));
    }
    tick();
    if (end) return;

    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [today?.check_in_time, today?.check_out_time, today?.total_hours]);

  const progress = Math.min(elapsedHours / REQUIRED_HOURS, 1);
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const h = Math.floor(elapsedHours);
  const m = Math.floor((elapsedHours - h) * 60);

  return (
    <Card>
      <CardContent className="flex items-center gap-6 p-5">
        <svg width="120" height="120" viewBox="0 0 120 120" className="shrink-0 -rotate-90">
          <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="hsl(var(--secondary))" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke={progress >= 1 ? "hsl(var(--success))" : "hsl(var(--primary))"}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <div>
          <p className="text-sm text-muted-foreground">Daily goal</p>
          <p className="text-2xl font-bold tabular-nums">
            {h}h {m}m <span className="text-base font-normal text-muted-foreground">/ {REQUIRED_HOURS}h</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {progress >= 1 ? "Goal reached — nice work." : `${Math.round(progress * 100)}% of today's target`}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
