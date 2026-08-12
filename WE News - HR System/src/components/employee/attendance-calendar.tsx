"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDay,
  isAfter,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, formatHours } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Database } from "@/types/database.types";

type AttendanceLog = Database["public"]["Tables"]["attendance_logs"]["Row"];

const DOT_STYLES: Record<string, string> = {
  present: "bg-success",
  late: "bg-warning",
  incomplete: "bg-warning",
  absent: "bg-destructive",
  on_leave: "bg-primary",
};

const LEGEND = [
  { label: "Present (8h+)", className: "bg-success" },
  { label: "Partial / Late", className: "bg-warning" },
  { label: "Absent", className: "bg-destructive" },
  { label: "Leave", className: "bg-primary" },
];

export function AttendanceCalendar({ userId }: { userId: string }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [logs, setLogs] = useState<Record<string, AttendanceLog>>({});
  const [selected, setSelected] = useState<Date | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const start = format(startOfMonth(month), "yyyy-MM-dd");
    const end = format(endOfMonth(month), "yyyy-MM-dd");

    supabase
      .from("attendance_logs")
      .select("*")
      .eq("user_id", userId)
      .gte("work_date", start)
      .lte("work_date", end)
      .then(({ data }) => {
        const map: Record<string, AttendanceLog> = {};
        (data ?? []).forEach((log) => (map[log.work_date] = log));
        setLogs(map);
      });
  }, [userId, month]);

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(month));
    const gridEnd = endOfWeek(endOfMonth(month));
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [month]);

  const selectedLog = selected ? logs[format(selected, "yyyy-MM-dd")] : undefined;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{format(month, "MMMM yyyy")}</CardTitle>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setMonth((m) => subMonths(m, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setMonth((m) => addMonths(m, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <div key={i} className="py-1 font-medium">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const log = logs[key];
            const inMonth = isSameMonth(day, month);
            const future = isAfter(day, new Date());
            const isWeekend = getDay(day) === 0 || getDay(day) === 6;
            let status: string | null = log?.status ?? null;
            if (!status && !future && !isWeekend && inMonth && !isToday(day)) status = "absent";

            return (
              <button
                key={key}
                disabled={!inMonth}
                onClick={() => setSelected(day)}
                className={cn(
                  "flex h-11 flex-col items-center justify-center gap-1 rounded-md text-sm transition-colors",
                  inMonth ? "hover:bg-accent" : "text-muted-foreground/30",
                  selected && isSameDay(day, selected) && "ring-2 ring-primary",
                  isToday(day) && "font-semibold text-primary"
                )}
              >
                {format(day, "d")}
                {status && inMonth && <span className={cn("h-1.5 w-1.5 rounded-full", DOT_STYLES[status])} />}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-3 border-t pt-3 text-xs text-muted-foreground">
          {LEGEND.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-full", l.className)} />
              {l.label}
            </span>
          ))}
        </div>

        {selected && (
          <div className="mt-4 rounded-lg border bg-muted/40 p-3 text-sm">
            <p className="font-medium">{format(selected, "EEEE, MMMM d")}</p>
            {selectedLog ? (
              <div className="mt-1 space-y-0.5 text-muted-foreground">
                <p>
                  In: {selectedLog.check_in_time ? format(new Date(selectedLog.check_in_time), "p") : "—"} · Out:{" "}
                  {selectedLog.check_out_time ? format(new Date(selectedLog.check_out_time), "p") : "—"}
                </p>
                <p>Total hours: {formatHours(selectedLog.total_hours)}</p>
                <p className="capitalize">Status: {selectedLog.status.replace("_", " ")}</p>
              </div>
            ) : (
              <p className="mt-1 text-muted-foreground">No attendance record for this day.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
