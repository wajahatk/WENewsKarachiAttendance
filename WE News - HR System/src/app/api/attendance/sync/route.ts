import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Same-origin endpoint the client posts check-in/out actions to instead of
 * calling the Supabase RPC directly. This indirection is what makes offline
 * queuing possible: the custom service worker (src/worker/service-worker.js)
 * intercepts POSTs to this exact path and, if the network is unavailable,
 * queues the request via the Background Sync API and replays it once
 * connectivity returns — none of that would be interceptable if the app
 * called Supabase's REST endpoint straight from the browser.
 *
 * Runs with the caller's own cookie-scoped session, so RLS + the geofence
 * check inside rpc_check_in/out still apply exactly as if the client had
 * called them directly.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const { type, latitude, longitude, method } = body ?? {};

  if (
    (type !== "check_in" && type !== "check_out") ||
    typeof latitude !== "number" ||
    typeof longitude !== "number"
  ) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const fn = type === "check_in" ? "rpc_check_in" : "rpc_check_out";
  const { data, error } = await supabase.rpc(fn, {
    p_latitude: latitude,
    p_longitude: longitude,
    p_method: method === "auto" ? "auto" : "manual",
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}
