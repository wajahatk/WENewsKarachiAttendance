import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run on every path except static assets and Next.js internals —
     * PWA files (manifest.json, sw.js, icons) are excluded via
     * PUBLIC_PATHS inside updateSession rather than here, since sw.js
     * must still get a NextResponse pass-through with correct headers.
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
