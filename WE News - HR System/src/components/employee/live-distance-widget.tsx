"use client";

import { LocateFixed, MapPinOff, Radar } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistance } from "@/lib/geolocation";
import { useGeofence } from "@/hooks/use-geofence";
import { Card, CardContent } from "@/components/ui/card";
import type { Database } from "@/types/database.types";

type OfficeLocation = Database["public"]["Tables"]["office_locations"]["Row"];

export function LiveDistanceWidget({ office }: { office: OfficeLocation | null }) {
  const { distanceMeters, withinFence, error, loading } = useGeofence(office);

  if (!office) {
    return (
      <Card className="border-warning/40 bg-warning/5">
        <CardContent className="flex items-center gap-3 p-4 text-sm">
          <MapPinOff className="h-5 w-5 shrink-0 text-warning" />
          <span>No office location assigned yet. Contact your admin to enable check-in.</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex items-center gap-3 p-4 text-sm text-destructive">
          <MapPinOff className="h-5 w-5 shrink-0" />
          <span>{error.message}</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("relative overflow-hidden transition-colors", withinFence ? "border-success/40 bg-success/5" : "border-muted")}>
      <CardContent className="flex items-center gap-4 p-4">
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
          {withinFence && (
            <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-success/40" />
          )}
          <div
            className={cn(
              "relative flex h-10 w-10 items-center justify-center rounded-full",
              withinFence ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"
            )}
          >
            {loading ? <Radar className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{office.name}</p>
          {loading || distanceMeters == null ? (
            <p className="font-medium">Locating…</p>
          ) : (
            <p className="font-medium">
              You are <span className="font-semibold">{formatDistance(distanceMeters)}</span> from the office —{" "}
              <span className={withinFence ? "text-success" : "text-muted-foreground"}>
                {withinFence ? "Check-in enabled" : "Move closer to check in"}
              </span>
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
