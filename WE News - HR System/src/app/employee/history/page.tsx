"use client";

import { Loader2 } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { AttendanceCalendar } from "@/components/employee/attendance-calendar";

export default function EmployeeHistoryPage() {
  const { profile, loading } = useProfile();

  if (loading || !profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Attendance history</h1>
      <AttendanceCalendar userId={profile.id} />
    </div>
  );
}
