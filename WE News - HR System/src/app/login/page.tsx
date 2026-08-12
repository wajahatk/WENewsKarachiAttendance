"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateDeviceId, collectDeviceInfo } from "@/lib/device-fingerprint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ViewState = "form" | "device-pending" | "device-error";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>("form");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const deviceId = getOrCreateDeviceId();
    const deviceInfo = collectDeviceInfo();

    const { data, error: verifyError } = await supabase.rpc("rpc_verify_device", {
      p_device_id: deviceId,
      p_device_info: deviceInfo,
    });

    if (verifyError) {
      await supabase.auth.signOut();
      setError(verifyError.message);
      setView("device-error");
      setLoading(false);
      return;
    }

    if (data?.status === "pending_approval") {
      await supabase.auth.signOut();
      setView("device-pending");
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user!.id)
      .single();

    router.push(profile?.role === "admin" ? "/admin" : "/employee");
    router.refresh();
  }

  if (view === "device-pending") {
    return (
      <AuthShell>
        <Card className="w-full max-w-md">
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-warning/15">
              <ShieldAlert className="h-6 w-6 text-warning" />
            </div>
            <CardTitle>Device not recognized</CardTitle>
            <CardDescription>
              An admin request has been sent to register this device. You&apos;ll be able to sign in here
              once it&apos;s approved.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" onClick={() => setView("form")}>
              Back to sign in
            </Button>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <MapPin className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>WE News HR</CardTitle>
          <CardDescription>Sign in to check in, track hours and manage leave.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-secondary/40 to-background p-4 safe-top safe-bottom">
      {children}
    </main>
  );
}
