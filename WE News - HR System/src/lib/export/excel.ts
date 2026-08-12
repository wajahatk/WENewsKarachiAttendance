import * as XLSX from "xlsx";
import { format } from "date-fns";
import type { ExportMeta, StaffSummaryRow, TimesheetRow } from "./types";

function autoSizeColumns(rows: Record<string, unknown>[]): { wch: number }[] {
  if (rows.length === 0) return [];
  const headers = Object.keys(rows[0]!);
  return headers.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...rows.map((r) => String(r[key] ?? "").length)
    );
    return { wch: Math.min(Math.max(maxLen + 2, 10), 40) };
  });
}

export function exportTimesheetExcel(rows: TimesheetRow[], meta: ExportMeta): void {
  const data = rows.map((r) => ({
    Employee: r.employeeName,
    Department: r.department ?? "—",
    Designation: r.designation ?? "—",
    Date: r.date,
    "Check In": r.checkIn ?? "—",
    "Check Out": r.checkOut ?? "—",
    "Total Hours": r.totalHours ?? "",
    "Overtime Hours": r.overtimeHours,
    "Under Hours": r.underHours,
    Status: r.status,
    Method: r.method,
  }));

  const sheet = XLSX.utils.json_to_sheet(data, { origin: "A3" });
  sheet["!cols"] = autoSizeColumns(data);
  XLSX.utils.sheet_add_aoa(sheet, [[meta.title], [meta.dateRangeLabel]], { origin: "A1" });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Timesheet");
  XLSX.writeFile(workbook, `timesheet_${format(meta.generatedAt, "yyyyMMdd_HHmm")}.xlsx`);
}

export function exportStaffSummaryExcel(rows: StaffSummaryRow[], meta: ExportMeta): void {
  const data = rows.map((r) => ({
    Employee: r.employeeName,
    Department: r.department ?? "—",
    Designation: r.designation ?? "—",
    "Present Days": r.presentDays,
    "Late Days": r.lateDays,
    "Absent Days": r.absentDays,
    "Leave Days": r.leaveDays,
    "Total Hours": r.totalHours,
    "Avg Hours/Day": r.avgHoursPerDay,
    "Attendance %": r.attendancePercentage,
  }));

  const sheet = XLSX.utils.json_to_sheet(data, { origin: "A3" });
  sheet["!cols"] = autoSizeColumns(data);
  XLSX.utils.sheet_add_aoa(sheet, [[meta.title], [meta.dateRangeLabel]], { origin: "A1" });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Staff Summary");
  XLSX.writeFile(workbook, `staff_summary_${format(meta.generatedAt, "yyyyMMdd_HHmm")}.xlsx`);
}

export function exportAttendanceLogsExcel(rows: TimesheetRow[], meta: ExportMeta): void {
  exportTimesheetExcel(rows, { ...meta, title: meta.title || "Attendance Logs" });
}
