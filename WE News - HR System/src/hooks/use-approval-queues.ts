"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type DeviceBindRequest = Database["public"]["Tables"]["device_bind_requests"]["Row"];
type ManualCheckRequest = Database["public"]["Tables"]["manual_check_requests"]["Row"];
type LeaveRequest = Database["public"]["Tables"]["leave_requests"]["Row"];

async function withRequesters<T extends { user_id: string }>(
  supabase: ReturnType<typeof createClient>,
  rows: T[]
): Promise<(T & { requester: Profile | null })[]> {
  if (rows.length === 0) return [];
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", userIds);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return rows.map((r) => ({ ...r, requester: byId.get(r.user_id) ?? null }));
}

function usePendingQueue<T extends { id: string; user_id: string; status: string; created_at: string }>(
  table: "device_bind_requests" | "manual_check_requests" | "leave_requests"
) {
  const [items, setItems] = useState<(T & { requester: Profile | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from(table)
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    const withNames = await withRequesters(supabase, (data ?? []) as unknown as T[]);
    setItems(withNames);
    setLoading(false);
  }, [supabase, table]);

  useEffect(() => {
    void refresh();
    const channel = supabase
      .channel(`${table}-queue`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => void refresh())
      .subscribe();
    return () => void supabase.removeChannel(channel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);

  return { items, loading, refresh };
}

export function useDeviceBindQueue() {
  return usePendingQueue<DeviceBindRequest>("device_bind_requests");
}
export function useManualCheckQueue() {
  return usePendingQueue<ManualCheckRequest>("manual_check_requests");
}
export function useLeaveQueue() {
  return usePendingQueue<LeaveRequest>("leave_requests");
}
