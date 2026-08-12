"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Registers the service worker and bridges its postMessage-based
 * "REQUEST_LOCATION_PING" events (fired from Periodic/one-shot Background
 * Sync, see src/worker/service-worker.js) to an actual Geolocation read —
 * the SW itself has no Geolocation API access, only an open window does.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").then((registration) => {
      registerPeriodicSync(registration);
    });

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "REQUEST_LOCATION_PING") {
        pingLocationOnce();
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, []);

  return null;
}

async function registerPeriodicSync(registration: ServiceWorkerRegistration) {
  const anyReg = registration as ServiceWorkerRegistration & {
    periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
  };
  if (!anyReg.periodicSync) return;

  try {
    const status = await navigator.permissions.query({
      name: "periodic-background-sync" as PermissionName,
    });
    if (status.state === "granted") {
      await anyReg.periodicSync.register("location-ping", {
        minInterval: 15 * 60 * 1000, // 15 minutes — the practical OS-enforced floor
      });
    }
  } catch {
    // Periodic Background Sync unsupported (iOS Safari, most non-installed
    // contexts) — the foreground watchPosition hook and manual check-in
    // button remain the guaranteed paths, so this is a silent no-op.
  }
}

function pingLocationOnce() {
  if (!("geolocation" in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const supabase = createClient();
      await supabase.rpc("rpc_update_live_location", {
        p_latitude: position.coords.latitude,
        p_longitude: position.coords.longitude,
        p_accuracy_m: position.coords.accuracy,
      });
    },
    () => {},
    { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 }
  );
}
