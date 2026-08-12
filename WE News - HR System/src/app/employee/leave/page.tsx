"use client";

import { Loader2 } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { LeaveApplicationForm } from "@/components/employee/leave-application-form";
import { LeaveRequestsList } from "@/components/employee/leave-requests-list";

export default function EmployeeLeavePage() {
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
      <h1 className="text-lg font-semibold">Leave</h1>
      <LeaveApplicationForm userId={profile.id} />
      <LeaveRequestsList userId={profile.id} />
    </div>
  );
}
