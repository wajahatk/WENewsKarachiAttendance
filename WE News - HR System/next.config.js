const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  // injectManifest mode: we own the service worker source (see
  // src/worker/service-worker.js) so it can also handle Background Sync
  // (queued check-in/out while offline) and Periodic Background Sync
  // (best-effort location pings on Android/Chromium; iOS Safari ignores
  // both APIs, which is exactly why the manual GPS-gated check-in button
  // exists as the guaranteed fallback).
  swSrc: "src/worker/service-worker.js",
  sw: "sw.js",
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
};

module.exports = withPWA(nextConfig);
