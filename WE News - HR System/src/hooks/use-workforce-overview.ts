"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type AttendanceLog = Database["public"]["Tables"]["attendance_logs"]["Row"];
type LiveLocation = Database["public"]["Tables"]["live_locations"]["Row"];

export interface WorkforceEntry {
  profile: Profile;
  today: AttendanceLog | null;
  live: LiveLocation | null;
  status: "on_site" | "out_of_bounds" | "on_leave" | "checked_out" | "not_checked_in";
}

const REFRESH_INTERVAL_MS = 30_000;

export function useWorkforceOverview() {
  const [entries, setEntries] = useState<WorkforceEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      const workDate = new Date().toISOString().slice(0, 10);
      const [{ data: profiles }, { data: logs }, { data: liveLocations }] = await Promise.all([
        supabase.from("profiles").select("*").eq("role", "employee").eq("is_active", true).order("full_name"),
        supabase.from("attendance_logs").select("*").eq("work_date", workDate),
        supabase.from("live_locations").select("*"),
      ]);
      if (!active) return;

      const logsByUser = new Map((logs ?? []).map((l) => [l.user_id, l]));
      const liveByUser = new Map((liveLocations ?? []).map((l) => [l.user_id, l]));

      const next: WorkforceEntry[] = (profiles ?? []).map((profile) => {
        const today = logsByUser.get(profile.id) ?? null;
        const live = liveByUser.get(profile.id) ?? null;
        let status: WorkforceEntry["status"] = "not_checked_in";
        if (today?.status === "on_leave") status = "on_leave";
        else if (today?.check_in_time && today?.check_out_time) status = "checked_out";
        else if (today?.check_in_time) status = live?.is_within_geofence === false ? "out_of_bounds" : "on_site";

        return { profile, today, live, status };
      });

      setEntries(next);
      setLoading(false);
    }

    void load();
    const interval = setInterval(load, REFRESH_INTERVAL_MS);

    const channel = supabase
      .channel("workforce-overview")
      .on("postgres_changes", { event: "*", schema: "public", table: "attendance_logs" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "live_locations" }, () => void load())
      .subscribe();

    return () => {
      active = false;
      clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, []);

  return { entries, loading };
}
