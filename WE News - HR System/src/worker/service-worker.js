/* eslint-disable no-restricted-globals */
// ═══════════════════════════════════════════════════════════════════════════
// Custom service worker (injectManifest source — see next.config.js).
//
// Responsibilities:
//   1. Precache the app shell so the PWA opens offline (workbox-precaching).
//   2. Runtime-cache Supabase REST/static responses.
//   3. Background Sync: if a check-in/out fails while offline, queue it and
//      replay automatically once connectivity returns (Android/Chromium —
//      the Sync API silently doesn't exist on iOS Safari, which is fine
//      because the app also always offers the manual GPS-gated button).
//   4. Periodic Background Sync: best-effort periodic location ping on
//      platforms that support it, so the admin live map stays fresh even
//      when the app isn't in the foreground. This is a progressive
//      enhancement only — never the sole mechanism relied on for fencing.
// ═══════════════════════════════════════════════════════════════════════════

import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { NetworkFirst, StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { BackgroundSyncPlugin } from "workbox-background-sync";

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// ── Runtime caching ──────────────────────────────────────────────────────
registerRoute(
  ({ url }) => url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/rest/"),
  new NetworkFirst({
    cacheName: "supabase-rest-cache",
    networkTimeoutSeconds: 8,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 5 * 60 }),
    ],
  })
);

registerRoute(
  ({ request }) => ["image", "font"].includes(request.destination),
  new StaleWhileRevalidate({
    cacheName: "asset-cache",
    plugins: [new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 30 * 24 * 60 * 60 })],
  })
);

// ── Background Sync: queued check-in/out ────────────────────────────────
// The client (see src/lib/offline-queue.ts) POSTs to this same-origin route
// when it detects the browser is offline or the request throws a network
// error; anything tagged for this queue is retried by the browser itself.
const attendanceSyncPlugin = new BackgroundSyncPlugin("attendance-queue", {
  maxRetentionTime: 24 * 60, // minutes (24h)
});

registerRoute(
  ({ url }) => url.pathname === "/api/attendance/sync",
  async (options) => {
    try {
      return await fetch(options.request.clone());
    } catch (err) {
      await attendanceSyncPlugin.pushRequest({ request: options.request });
      return new Response(
        JSON.stringify({ queued: true, message: "Saved offline — will sync automatically." }),
        { status: 202, headers: { "Content-Type": "application/json" } }
      );
    }
  },
  "POST"
);

// ── Periodic Background Sync (progressive enhancement) ───────────────────
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "location-ping") {
    event.waitUntil(pingLocationIfPossible());
  }
});

// Regular (one-shot) Background Sync fallback, triggered by the client
// registering `sync.register('location-ping-once')` when it briefly loses
// and regains connectivity.
self.addEventListener("sync", (event) => {
  if (event.tag === "location-ping-once") {
    event.waitUntil(pingLocationIfPossible());
  }
});

async function pingLocationIfPossible() {
  const clientsList = await self.clients.matchAll({ type: "window" });
  // The service worker itself has no Geolocation API access — it asks an
  // open window client to take a reading and post it, if one exists.
  for (const client of clientsList) {
    client.postMessage({ type: "REQUEST_LOCATION_PING" });
  }
}

// ── Push notifications (admin → employee: device approved, leave decided) ─
self.addEventListener("push", (event) => {
  if (!event.data) return;
  const payload = event.data.json();
  event.waitUntil(
    self.registration.showNotification(payload.title || "WE News HR", {
      body: payload.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: payload.url ? { url: payload.url } : undefined,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(self.clients.openWindow(url));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
