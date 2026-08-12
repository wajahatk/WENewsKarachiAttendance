export interface AttendanceActionPayload {
  type: "check_in" | "check_out";
  latitude: number;
  longitude: number;
  method: "auto" | "manual";
}

export interface AttendanceActionResult {
  queued: boolean;
  data?: unknown;
  error?: string;
}

/**
 * Posts to /api/attendance/sync rather than calling the Supabase RPC
 * directly — see the route handler and src/worker/service-worker.js for why:
 * this indirection is what lets the service worker's Background Sync queue
 * pick the request up when the network is down and replay it later.
 */
export async function submitAttendanceAction(payload: AttendanceActionPayload): Promise<AttendanceActionResult> {
  try {
    const res = await fetch("/api/attendance/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.status === 202) {
      return { queued: true };
    }

    const body = await res.json();
    if (!res.ok) {
      return { queued: false, error: body.error || "Request failed" };
    }
    return { queued: false, data: body.data };
  } catch {
    // fetch threw outright (fully offline, no service worker interception
    // available e.g. unsupported browser) — surface as a normal error so
    // the UI can prompt a retry instead of pretending it queued.
    return { queued: false, error: "You appear to be offline. Please try again once connected." };
  }
}
