"use client";

import { useWorkforceOverview } from "@/hooks/use-workforce-overview";
import { useOfficeLocations } from "@/hooks/use-office-locations";
import { MetricsCards } from "@/components/admin/metrics-cards";
import { LiveStatusGrid } from "@/components/admin/live-status-grid";
import { GeofenceRadar } from "@/components/admin/geofence-radar";

export default function AdminOverviewPage() {
  const { entries, loading } = useWorkforceOverview();
  const { offices } = useOfficeLocations();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Overview</h1>
        <p className="text-sm text-muted-foreground">Real-time attendance and geofence status across your workforce.</p>
      </div>

      <MetricsCards entries={entries} />

      <div className="grid gap-4 lg:grid-cols-2">
        <GeofenceRadar office={offices[0] ?? null} entries={entries} />
        <LiveStatusGrid entries={entries} loading={loading} />
      </div>
    </div>
  );
}
