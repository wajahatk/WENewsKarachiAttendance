"use client";

import { useMemo, useState } from "react";
import { bearingDegrees } from "@/lib/geolocation";
import { cn, initials } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { WorkforceEntry } from "@/hooks/use-workforce-overview";
import type { Database } from "@/types/database.types";

type OfficeLocation = Database["public"]["Tables"]["office_locations"]["Row"];

const STATUS_COLOR: Record<WorkforceEntry["status"], string> = {
  on_site: "bg-success border-success",
  out_of_bounds: "bg-destructive border-destructive",
  on_leave: "bg-primary border-primary",
  checked_out: "bg-muted-foreground border-muted-foreground",
  not_checked_in: "bg-muted-foreground/40 border-muted-foreground/40",
};

const SIZE = 280;
const CENTER = SIZE / 2;
const MAX_PLOT_RADIUS = CENTER - 24;

/**
 * Lightweight radar-style relative-position visualization — pins plotted by
 * true bearing/distance from the office center, distance compressed on a
 * sqrt scale so nearby clustering near the fence boundary stays legible
 * without needing a tile-based map provider/API key.
 */
export function GeofenceRadar({ office, entries }: { office: OfficeLocation | null; entries: WorkforceEntry[] }) {
  const [hovered, setHovered] = useState<string | null>(null);

  const plotted = useMemo(() => {
    if (!office) return [];
    const withLive = entries.filter((e) => e.live && e.status !== "checked_out" && e.status !== "not_checked_in");
    const maxDistance = Math.max(office.radius_meters * 2.5, ...withLive.map((e) => e.live!.distance_m ?? 0), 1);

    return withLive.map((e) => {
      const distance = e.live?.distance_m ?? 0;
      const bearing = bearingDegrees(office.latitude, office.longitude, e.live!.latitude, e.live!.longitude);
      const scaled = Math.sqrt(Math.min(distance, maxDistance) / maxDistance) * MAX_PLOT_RADIUS;
      const rad = ((bearing - 90) * Math.PI) / 180;
      return {
        entry: e,
        x: CENTER + scaled * Math.cos(rad),
        y: CENTER + scaled * Math.sin(rad),
        distance,
      };
    });
  }, [office, entries]);

  const fenceRadiusPx = office ? (Math.sqrt(Math.min(office.radius_meters, office.radius_meters * 2.5) / (office.radius_meters * 2.5)) * MAX_PLOT_RADIUS) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Live positions</CardTitle>
      </CardHeader>
      <CardContent>
        {!office ? (
          <p className="text-sm text-muted-foreground">No office location configured yet.</p>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <svg width={SIZE} height={SIZE} className="max-w-full">
              <circle cx={CENTER} cy={CENTER} r={MAX_PLOT_RADIUS} fill="none" stroke="hsl(var(--border))" strokeDasharray="4 4" />
              <circle cx={CENTER} cy={CENTER} r={fenceRadiusPx} fill="hsl(var(--success) / 0.08)" stroke="hsl(var(--success) / 0.5)" />
              <circle cx={CENTER} cy={CENTER} r={5} fill="hsl(var(--primary))" />
              <text x={CENTER} y={CENTER - 12} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                {office.name}
              </text>

              {plotted.map(({ entry, x, y }) => (
                <g
                  key={entry.profile.id}
                  transform={`translate(${x}, ${y})`}
                  onMouseEnter={() => setHovered(entry.profile.id)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer"
                >
                  <circle r={9} className={cn(STATUS_COLOR[entry.status])} stroke="white" strokeWidth={1.5} />
                  <text textAnchor="middle" dy="3.5" className="fill-white text-[8px] font-semibold">
                    {initials(entry.profile.full_name || entry.profile.email).slice(0, 1)}
                  </text>
                  {hovered === entry.profile.id && (
                    <g transform="translate(12, -10)">
                      <rect width={120} height={34} rx={6} fill="hsl(var(--popover))" stroke="hsl(var(--border))" />
                      <text x={8} y={14} className="fill-current text-[9px] font-medium">
                        {entry.profile.full_name}
                      </text>
                      <text x={8} y={26} className="fill-muted-foreground text-[8px]">
                        {Math.round(entry.live?.distance_m ?? 0)}m away
                      </text>
                    </g>
                  )}
                </g>
              ))}
            </svg>
            <div className="flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
              <Legend color="bg-success" label="On site" />
              <Legend color="bg-destructive" label="Out of bounds" />
              <Legend color="bg-primary" label="On leave" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 rounded-full", color)} />
      {label}
    </span>
  );
}
