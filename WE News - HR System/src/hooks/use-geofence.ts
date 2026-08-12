"use client";

import { useEffect, useRef, useState } from "react";
import { evaluateGeofence, GeolocationError, watchPosition } from "@/lib/geolocation";
import { createClient } from "@/lib/supabase/client";

interface OfficeLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
}

interface UseGeofenceResult {
  distanceMeters: number | null;
  withinFence: boolean;
  accuracy: number | null;
  error: GeolocationError | null;
  loading: boolean;
}

const LOCATION_PING_THROTTLE_MS = 60_000;

/**
 * Foreground live-tracking hook backing the "You are Xm from the office"
 * widget and the geofence-gated check-in/out button. Uses watchPosition
 * (continuous) rather than polling getCurrentPosition, and throttles the
 * live_locations upsert so the admin map updates roughly once a minute
 * without hammering the DB on every GPS tick.
 */
export function useGeofence(office: OfficeLocation | null): UseGeofenceResult {
  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [error, setError] = useState<GeolocationError | null>(null);
  const [loading, setLoading] = useState(true);
  const lastPingRef = useRef(0);

  useEffect(() => {
    if (!office) {
      setLoading(false);
      return;
    }
    const supabase = createClient();

    const stop = watchPosition(
      (coords) => {
        setLoading(false);
        setError(null);
        setAccuracy(coords.accuracy);
        const result = evaluateGeofence(coords, office);
        setDistanceMeters(result.distanceMeters);

        const now = Date.now();
        if (now - lastPingRef.current > LOCATION_PING_THROTTLE_MS) {
          lastPingRef.current = now;
          void supabase.rpc("rpc_update_live_location", {
            p_latitude: coords.latitude,
            p_longitude: coords.longitude,
            p_accuracy_m: coords.accuracy,
          });
        }
      },
      (err) => {
        setLoading(false);
        setError(err);
      }
    );

    return stop;
  }, [office]);

  return {
    distanceMeters,
    withinFence: office != null && distanceMeters != null && distanceMeters <= office.radius_meters,
    accuracy,
    error,
    loading,
  };
}
