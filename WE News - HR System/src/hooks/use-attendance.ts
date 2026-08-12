"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database.types";

type AttendanceLog = Database["public"]["Tables"]["attendance_logs"]["Row"];

interface UseAttendanceResult {
  today: AttendanceLog | null;
  loading: boolean;
  error: string | null;
  checkIn: (lat: number, lng: number, method?: "auto" | "manual") => Promise<void>;
  checkOut: (lat: number, lng: number, method?: "auto" | "manual") => Promise<void>;
  refresh: () => Promise<void>;
}

export function useAttendance(userId: string | null): UseAttendanceResult {
  const [today, setToday] = useState<AttendanceLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const refresh = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const workDate = new Date().toISOString().slice(0, 10);
    const { data, error: fetchError } = await supabase
      .from("attendance_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("work_date", workDate)
      .maybeSingle();

    if (fetchError) setError(fetchError.message);
    else {
      setToday(data);
      setError(null);
    }
    setLoading(false);
  }, [userId, supabase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const checkIn = useCallback(
    async (lat: number, lng: number, method: "auto" | "manual" = "manual") => {
      setError(null);
      const { data, error: rpcError } = await supabase.rpc("rpc_check_in", {
        p_latitude: lat,
        p_longitude: lng,
        p_method: method,
      });
      if (rpcError) {
        setError(rpcError.message);
        throw rpcError;
      }
      setToday(data);
    },
    [supabase]
  );

  const checkOut = useCallback(
    async (lat: number, lng: number, method: "auto" | "manual" = "manual") => {
      setError(null);
      const { data, error: rpcError } = await supabase.rpc("rpc_check_out", {
        p_latitude: lat,
        p_longitude: lng,
        p_method: method,
      });
      if (rpcError) {
        setError(rpcError.message);
        throw rpcError;
      }
      setToday(data);
    },
    [supabase]
  );

  return { today, loading, error, checkIn, checkOut, refresh };
}
