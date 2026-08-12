"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database.types";

type OfficeLocation = Database["public"]["Tables"]["office_locations"]["Row"];

export function useOfficeLocation(officeLocationId: string | null | undefined) {
  const [office, setOffice] = useState<OfficeLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!officeLocationId) {
      setOffice(null);
      setLoading(false);
      return;
    }
    const supabase = createClient();
    setLoading(true);
    supabase
      .from("office_locations")
      .select("*")
      .eq("id", officeLocationId)
      .single()
      .then(({ data }) => {
        setOffice(data);
        setLoading(false);
      });
  }, [officeLocationId]);

  return { office, loading };
}
