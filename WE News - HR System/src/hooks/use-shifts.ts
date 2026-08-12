"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database.types";

type Shift = Database["public"]["Tables"]["shifts"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function useShifts() {
  const [shifts, setShifts] = useState<(Shift & { assignee: Profile | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data: shiftRows } = await supabase.from("shifts").select("*").order("created_at", { ascending: false });
    const userIds = [...new Set((shiftRows ?? []).map((s) => s.user_id).filter((id): id is string => !!id))];
    const { data: profiles } =
      userIds.length > 0 ? await supabase.from("profiles").select("*").in("id", userIds) : { data: [] };
    const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
    setShifts((shiftRows ?? []).map((s) => ({ ...s, assignee: s.user_id ? (byId.get(s.user_id) ?? null) : null })));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { shifts, loading, refresh };
}
