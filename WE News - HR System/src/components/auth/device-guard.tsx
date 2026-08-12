"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateDeviceId, collectDeviceInfo } from "@/lib/device-fingerprint";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Re-checks device binding on every protected-route mount, not just at
 * login — covers the case where an admin unbinds this device (or approves
 * a different one) while the employee still has a live session/tab open.
 * Wraps children and only renders them once the device is confirmed
 * approved; otherwise shows the same blocking message as the login screen
 * and signs the session out.
 */
export function DeviceGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "approved" | "blocked">("checking");

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    async function check() {
      const deviceId = getOrCreateDeviceId();
      const { data, error } = await supabase.rpc("rpc_verify_device", {
        p_device_id: deviceId,
        p_device_info: collectDeviceInfo(),
      });
      if (cancelled) return;

      if (error || data?.status === "pending_approval") {
        await supabase.auth.signOut();
        if (!cancelled) setStatus("blocked");
        return;
      }
      setStatus("approved");
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (status === "blocked") {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-warning/15">
              <ShieldAlert className="h-6 w-6 text-warning" />
            </div>
            <CardTitle>Device not recognized</CardTitle>
            <CardDescription>
              This device is no longer approved for your account. An admin request has been sent — you can
              sign in again once it&apos;s approved.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => router.replace("/login")}>
              Back to sign in
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
