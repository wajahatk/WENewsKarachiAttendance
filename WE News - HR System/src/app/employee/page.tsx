"use client";

import { Loader2 } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { useOfficeLocation } from "@/hooks/use-office-location";
import { useAttendance } from "@/hooks/use-attendance";
import { ProfileHeader } from "@/components/employee/profile-header";
import { LiveDistanceWidget } from "@/components/employee/live-distance-widget";
import { HoursGoalTracker } from "@/components/employee/hours-goal-tracker";
import { CheckInOutCard } from "@/components/employee/check-in-out-card";
import { CorrectionRequestDialog } from "@/components/employee/correction-request-dialog";

export default function EmployeeDashboardPage() {
  const { profile, loading: profileLoading } = useProfile();
  const { office } = useOfficeLocation(profile?.office_location_id);
  const { today, refresh } = useAttendance(profile?.id ?? null);

  if (profileLoading || !profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ProfileHeader profile={profile} today={today} />
      <HoursGoalTracker today={today} />
      <LiveDistanceWidget office={office} />
      <CheckInOutCard userId={profile.id} office={office} onChange={refresh} />
      <CorrectionRequestDialog userId={profile.id} />
    </div>
  );
}
