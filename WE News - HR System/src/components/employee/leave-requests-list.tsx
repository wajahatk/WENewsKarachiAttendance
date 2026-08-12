"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Database, RequestStatus } from "@/types/database.types";

type LeaveRequest = Database["public"]["Tables"]["leave_requests"]["Row"];

const STATUS_VARIANT: Record<RequestStatus, "warning" | "success" | "destructive"> = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
};

export function LeaveRequestsList({ userId }: { userId: string }) {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    supabase
      .from("leave_requests")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (active) {
          setRequests(data ?? []);
          setLoading(false);
        }
      });

    const channel = supabase
      .channel(`leave-requests-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leave_requests", filter: `user_id=eq.${userId}` },
        () => {
          supabase
            .from("leave_requests")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(20)
            .then(({ data }) => active && setRequests(data ?? []));
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Your leave applications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && requests.length === 0 && (
          <p className="text-sm text-muted-foreground">No leave applications yet.</p>
        )}
        {requests.map((r) => (
          <div key={r.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium capitalize">{r.leave_type} leave</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(r.start_date), "MMM d")} – {format(new Date(r.end_date), "MMM d, yyyy")}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{r.reason}</p>
            </div>
            <Badge variant={STATUS_VARIANT[r.status]} className="shrink-0 capitalize">
              {r.status}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
