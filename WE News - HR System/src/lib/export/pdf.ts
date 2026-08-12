import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import type { ExportMeta, StaffSummaryRow, TimesheetRow } from "./types";

const BRAND_COLOR: [number, number, number] = [37, 99, 235]; // primary blue

function addHeader(doc: jsPDF, meta: ExportMeta) {
  doc.setFillColor(...BRAND_COLOR);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text(meta.title, 14, 12);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  if (meta.subtitle) doc.text(meta.subtitle, 14, 19);
  doc.text(meta.dateRangeLabel, doc.internal.pageSize.getWidth() - 14, 12, { align: "right" });
  doc.text(`Generated ${format(meta.generatedAt, "PPP p")}`, doc.internal.pageSize.getWidth() - 14, 19, {
    align: "right",
  });
  doc.setTextColor(0, 0, 0);
}

function addFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `WE News HR — Attendance System · Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" }
    );
  }
}

export function exportTimesheetPDF(rows: TimesheetRow[], meta: ExportMeta): void {
  const doc = new jsPDF({ orientation: "landscape" });
  addHeader(doc, meta);

  autoTable(doc, {
    startY: 32,
    head: [
      ["Employee", "Department", "Date", "Check In", "Check Out", "Hours", "OT", "Under", "Status", "Method"],
    ],
    body: rows.map((r) => [
      r.employeeName,
      r.department ?? "—",
      r.date,
      r.checkIn ?? "—",
      r.checkOut ?? "—",
      r.totalHours != null ? r.totalHours.toFixed(2) : "—",
      r.overtimeHours.toFixed(2),
      r.underHours.toFixed(2),
      r.status,
      r.method,
    ]),
    headStyles: { fillColor: BRAND_COLOR, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: "bold" } },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 8) {
        const status = String(data.cell.raw).toLowerCase();
        if (status === "late") data.cell.styles.textColor = [217, 119, 6];
        if (status === "absent") data.cell.styles.textColor = [220, 38, 38];
        if (status === "present") data.cell.styles.textColor = [22, 163, 74];
        if (status === "on_leave") data.cell.styles.textColor = [37, 99, 235];
      }
    },
  });

  addFooter(doc);
  doc.save(`timesheet_${format(meta.generatedAt, "yyyyMMdd_HHmm")}.pdf`);
}

export function exportStaffSummaryPDF(rows: StaffSummaryRow[], meta: ExportMeta): void {
  const doc = new jsPDF({ orientation: "landscape" });
  addHeader(doc, meta);

  autoTable(doc, {
    startY: 32,
    head: [
      [
        "Employee",
        "Department",
        "Designation",
        "Present",
        "Late",
        "Absent",
        "Leave",
        "Total Hrs",
        "Avg Hrs/Day",
        "Attendance %",
      ],
    ],
    body: rows.map((r) => [
      r.employeeName,
      r.department ?? "—",
      r.designation ?? "—",
      r.presentDays,
      r.lateDays,
      r.absentDays,
      r.leaveDays,
      r.totalHours.toFixed(1),
      r.avgHoursPerDay.toFixed(2),
      `${r.attendancePercentage.toFixed(1)}%`,
    ]),
    headStyles: { fillColor: BRAND_COLOR, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: "bold" } },
  });

  addFooter(doc);
  doc.save(`staff_summary_${format(meta.generatedAt, "yyyyMMdd_HHmm")}.pdf`);
}
