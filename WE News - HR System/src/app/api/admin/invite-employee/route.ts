import { NextResponse } from "next/server";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

/**
 * Admin-only: invites a new employee by email (Supabase sends the
 * password-setup email via its built-in auth email templates). Requires the
 * service role key because auth.admin.* isn't reachable with the anon key —
 * so the caller's admin-ness is verified first, server-side, against their
 * own session before touching anything with elevated privileges.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Only admins can invite employees" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/login`;

  const { data: invited, error } = await serviceClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName || undefined },
    redirectTo,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ userId: invited.user.id });
}
