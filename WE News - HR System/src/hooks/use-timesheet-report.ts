"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import type { StaffSummaryRow, TimesheetRow } from "@/lib/export/types";
import type { Database } from "@/types/database.types";

type AttendanceLog = Database["public"]["Tables"]["attendance_logs"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function useTimesheetReport(startDate: string, endDate: string) {
  const [rows, setRows] = useState<TimesheetRow[]>([]);
  const [summary, setSummary] = useState<StaffSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data: logs } = await supabase
      .from("attendance_logs")
      .select("*")
      .gte("work_date", startDate)
      .lte("work_date", endDate)
      .order("work_date", { ascending: false });

    const { data: profiles } = await supabase.from("profiles").select("*").eq("role", "employee");
    const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

    const timesheetRows: TimesheetRow[] = (logs ?? []).map((log) => toRow(log, profileById.get(log.user_id)));
    setRows(timesheetRows);
    setSummary(buildSummary(logs ?? [], profiles ?? []));
    setLoading(false);
  }, [supabase, startDate, endDate]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { rows, summary, loading, refresh };
}

function toRow(log: AttendanceLog, profile: Profile | undefined): TimesheetRow {
  return {
    employeeName: profile?.full_name || profile?.email || "Unknown",
    department: profile?.department ?? null,
    designation: profile?.designation ?? null,
    date: format(new Date(log.work_date), "yyyy-MM-dd"),
    checkIn: log.check_in_time ? format(new Date(log.check_in_time), "p") : null,
    checkOut: log.check_out_time ? format(new Date(log.check_out_time), "p") : null,
    totalHours: log.total_hours,
    overtimeHours: log.overtime_hours,
    underHours: log.under_hours,
    status: log.status,
    method: log.method,
  };
}

function buildSummary(logs: AttendanceLog[], profiles: Profile[]): StaffSummaryRow[] {
  const byUser = new Map<string, AttendanceLog[]>();
  logs.forEach((log) => {
    const list = byUser.get(log.user_id) ?? [];
    list.push(log);
    byUser.set(log.user_id, list);
  });

  return profiles
    .map((profile) => {
      const entries = byUser.get(profile.id) ?? [];
      const presentDays = entries.filter((e) => e.status === "present").length;
      const lateDays = entries.filter((e) => e.status === "late").length;
      const leaveDays = entries.filter((e) => e.status === "on_leave").length;
      const absentDays = entries.filter((e) => e.status === "absent").length;
      const totalHours = entries.reduce((sum, e) => sum + (e.total_hours ?? 0), 0);
      const workedDays = entries.filter((e) => e.total_hours != null).length;
      const trackedDays = entries.length || 1;

      return {
        employeeName: profile.full_name || profile.email,
        department: profile.department,
        designation: profile.designation,
        presentDays,
        lateDays,
        absentDays,
        leaveDays,
        totalHours,
        avgHoursPerDay: workedDays > 0 ? totalHours / workedDays : 0,
        attendancePercentage: ((presentDays + lateDays) / trackedDays) * 100,
      };
    })
    .filter((row) => row.presentDays + row.lateDays + row.absentDays + row.leaveDays > 0);
}
