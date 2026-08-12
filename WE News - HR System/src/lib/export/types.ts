export interface TimesheetRow {
  employeeName: string;
  department: string | null;
  designation: string | null;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  totalHours: number | null;
  overtimeHours: number;
  underHours: number;
  status: string;
  method: string;
}

export interface StaffSummaryRow {
  employeeName: string;
  department: string | null;
  designation: string | null;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  leaveDays: number;
  totalHours: number;
  avgHoursPerDay: number;
  attendancePercentage: number;
}

export interface ExportMeta {
  title: string;
  subtitle?: string;
  generatedAt: Date;
  dateRangeLabel: string;
}
