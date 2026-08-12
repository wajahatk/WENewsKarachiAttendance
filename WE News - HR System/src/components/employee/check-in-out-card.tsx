"use client";

import { useState } from "react";
import { format } from "date-fns";
import { LogIn, LogOut, Loader2 } from "lucide-react";
import { useGeofence } from "@/hooks/use-geofence";
import { useAttendance } from "@/hooks/use-attendance";
import { useToast } from "@/hooks/use-toast";
import { getCurrentPosition } from "@/lib/geolocation";
import { submitAttendanceAction } from "@/lib/offline-queue";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Database } from "@/types/database.types";

type OfficeLocation = Database["public"]["Tables"]["office_locations"]["Row"];

export function CheckInOutCard({
  userId,
  office,
  onChange,
}: {
  userId: string;
  office: OfficeLocation | null;
  onChange?: () => void;
}) {
  const { distanceMeters, withinFence, loading: locLoading, error: geoError } = useGeofence(office);
  const { today, refresh } = useAttendance(userId);
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const hasCheckedIn = Boolean(today?.check_in_time);
  const hasCheckedOut = Boolean(today?.check_out_time);
  const canAct = withinFence && !locLoading && distanceMeters != null;

  async function handleAction() {
    if (distanceMeters == null || !office) return;
    setSubmitting(true);
    try {
      const coords = await getCurrentPosition();
      const result = await submitAttendanceAction({
        type: hasCheckedIn ? "check_out" : "check_in",
        latitude: coords.latitude,
        longitude: coords.longitude,
        method: "manual",
      });

      if (result.error) {
        toast({ title: "Action failed", description: result.error, variant: "destructive" });
      } else if (result.queued) {
        toast({
          title: "Saved offline",
          description: "You're offline — this will sync automatically once you're back online.",
        });
      } else {
        toast({
          title: hasCheckedIn ? "Checked out" : "Checked in",
          description: `Recorded at ${format(new Date(), "p")}`,
        });
        await refresh();
        onChange?.();
      }
    } catch (err) {
      toast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (hasCheckedIn && hasCheckedOut) {
    return (
      <Card>
        <CardContent className="p-5 text-center">
          <p className="font-medium">Attendance complete for today</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {today?.check_in_time && format(new Date(today.check_in_time), "p")} —{" "}
            {today?.check_out_time && format(new Date(today.check_out_time), "p")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const label = hasCheckedIn ? "Check Out" : "Check In";
  const Icon = hasCheckedIn ? LogOut : LogIn;

  return (
    <Card>
      <CardContent className="p-5">
        <Button
          size="lg"
          className="h-16 w-full text-lg"
          variant={hasCheckedIn ? "destructive" : "default"}
          disabled={!canAct || submitting || !!geoError}
          onClick={handleAction}
        >
          {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
          {label}
        </Button>
        {!canAct && !geoError && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {locLoading ? "Getting your location…" : "Get within the office radius to enable this button."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
