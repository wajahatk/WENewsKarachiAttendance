"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TABLES = ["device_bind_requests", "manual_check_requests", "leave_requests"] as const;

/** Live count of pending items across all three approval queues, for the sidebar badge. */
export function usePendingApprovalCount(): number {
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function refreshAll() {
      const results = await Promise.all(
        TABLES.map((table) =>
          supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "pending")
        )
      );
      if (!active) return;
      const next: Record<string, number> = {};
      TABLES.forEach((table, i) => (next[table] = results[i].count ?? 0));
      setCounts(next);
    }

    void refreshAll();

    const channel = supabase.channel("pending-approval-counts");
    TABLES.forEach((table) => {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, () => void refreshAll());
    });
    channel.subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  return Object.values(counts).reduce((sum, n) => sum + n, 0);
}
