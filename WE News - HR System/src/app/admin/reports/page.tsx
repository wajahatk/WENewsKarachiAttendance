"use client";

import { useMemo, useState } from "react";
import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subDays } from "date-fns";
import { FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { formatHours } from "@/lib/utils";
import { useTimesheetReport } from "@/hooks/use-timesheet-report";
import { exportStaffSummaryExcel, exportTimesheetExcel } from "@/lib/export/excel";
import { exportStaffSummaryPDF, exportTimesheetPDF } from "@/lib/export/pdf";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PRESETS = [
  { label: "Today", get: () => ({ start: new Date(), end: new Date() }) },
  { label: "This week", get: () => ({ start: startOfWeek(new Date()), end: endOfWeek(new Date()) }) },
  { label: "This month", get: () => ({ start: startOfMonth(new Date()), end: endOfMonth(new Date()) }) },
  { label: "Last 30 days", get: () => ({ start: subDays(new Date(), 30), end: new Date() }) },
];

export default function ReportsPage() {
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const { rows, summary, loading } = useTimesheetReport(startDate, endDate);

  const meta = useMemo(
    () => ({
      title: "WE News HR — Attendance Report",
      generatedAt: new Date(),
      dateRangeLabel: `${format(new Date(startDate), "PP")} – ${format(new Date(endDate), "PP")}`,
    }),
    [startDate, endDate]
  );

  const totals = useMemo(() => {
    const totalHours = rows.reduce((s, r) => s + (r.totalHours ?? 0), 0);
    const avgHours = rows.length > 0 ? totalHours / rows.length : 0;
    const lateCount = rows.filter((r) => r.status === "late").length;
    const leaveCount = rows.filter((r) => r.status === "on_leave").length;
    const attendancePct = rows.length > 0 ? (rows.filter((r) => r.status === "present" || r.status === "late").length / rows.length) * 100 : 0;
    return { avgHours, lateCount, leaveCount, attendancePct };
  }, [rows]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">Generate timesheets and staff summaries, export to PDF or Excel.</p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="space-y-1.5">
            <Label>From</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>To</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <Button
                key={p.label}
                variant="outline"
                size="sm"
                onClick={() => {
                  const { start, end } = p.get();
                  setStartDate(format(start, "yyyy-MM-dd"));
                  setEndDate(format(end, "yyyy-MM-dd"));
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Avg hours/day" value={formatHours(totals.avgHours)} />
        <StatTile label="Attendance %" value={`${totals.attendancePct.toFixed(1)}%`} />
        <StatTile label="Late arrivals" value={String(totals.lateCount)} />
        <StatTile label="Leave days" value={String(totals.leaveCount)} />
      </div>

      <Tabs defaultValue="timesheet">
        <TabsList>
          <TabsTrigger value="timesheet">Timesheet</TabsTrigger>
          <TabsTrigger value="summary">Staff summary</TabsTrigger>
        </TabsList>

        <TabsContent value="timesheet">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Attendance log ({rows.length})</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => exportTimesheetPDF(rows, meta)}>
                  <FileText className="h-4 w-4" /> PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportTimesheetExcel(rows, meta)}>
                  <FileSpreadsheet className="h-4 w-4" /> Excel
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-muted-foreground" />
              ) : (
                <div className="max-h-[480px] overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-background text-left text-xs text-muted-foreground">
                      <tr className="border-b">
                        <th className="p-3">Employee</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">In</th>
                        <th className="p-3">Out</th>
                        <th className="p-3">Hours</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={i} className="border-b last:border-0">
                          <td className="p-3 font-medium">{r.employeeName}</td>
                          <td className="p-3">{r.date}</td>
                          <td className="p-3">{r.checkIn ?? "—"}</td>
                          <td className="p-3">{r.checkOut ?? "—"}</td>
                          <td className="p-3">{formatHours(r.totalHours)}</td>
                          <td className="p-3">
                            <Badge variant={statusVariant(r.status)} className="capitalize">
                              {r.status.replace("_", " ")}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Staff summary ({summary.length})</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => exportStaffSummaryPDF(summary, meta)}>
                  <FileText className="h-4 w-4" /> PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportStaffSummaryExcel(summary, meta)}>
                  <FileSpreadsheet className="h-4 w-4" /> Excel
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[480px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background text-left text-xs text-muted-foreground">
                    <tr className="border-b">
                      <th className="p-3">Employee</th>
                      <th className="p-3">Present</th>
                      <th className="p-3">Late</th>
                      <th className="p-3">Leave</th>
                      <th className="p-3">Total hrs</th>
                      <th className="p-3">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.map((r, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="p-3 font-medium">{r.employeeName}</td>
                        <td className="p-3">{r.presentDays}</td>
                        <td className="p-3">{r.lateDays}</td>
                        <td className="p-3">{r.leaveDays}</td>
                        <td className="p-3">{r.totalHours.toFixed(1)}</td>
                        <td className="p-3">{r.attendancePercentage.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function statusVariant(status: string): "success" | "warning" | "destructive" | "default" | "secondary" {
  if (status === "present") return "success";
  if (status === "late" || status === "incomplete") return "warning";
  if (status === "absent") return "destructive";
  if (status === "on_leave") return "default";
  return "secondary";
}
