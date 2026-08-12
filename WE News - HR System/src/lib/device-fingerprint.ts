/**
 * Device identity for the "single active device" anti-cheating gate.
 *
 * A random UUID persisted in localStorage is the primary key — it survives
 * app updates and is what actually gets compared against
 * profiles.active_device_id server-side. A coarse hardware/browser
 * fingerprint is stored alongside it (device_bind_requests.device_info,
 * profiles.device_info) purely as *admin-facing context* ("Chrome on
 * Windows, 2 days ago") when approving a bind request — it is intentionally
 * NOT used as the identity itself, since fingerprints alone are spoofable
 * and collide across devices with identical hardware/software.
 *
 * localStorage is scoped per-browser-per-device, so clearing site data (or
 * switching browsers) is indistinguishable from switching devices — which
 * is correct for the "one device per employee" requirement here: any of
 * those triggers a fresh admin approval, by design.
 */

const DEVICE_ID_KEY = "we_hr_device_id";

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export interface DeviceInfo {
  userAgent: string;
  platform: string;
  language: string;
  screen: string;
  timezone: string;
  isStandalone: boolean;
  touchPoints: number;
}

export function collectDeviceInfo(): DeviceInfo {
  if (typeof window === "undefined") {
    return {
      userAgent: "",
      platform: "",
      language: "",
      screen: "",
      timezone: "",
      isStandalone: false,
      touchPoints: 0,
    };
  }
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform || "unknown",
    language: navigator.language,
    screen: `${window.screen.width}x${window.screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    isStandalone: window.matchMedia("(display-mode: standalone)").matches,
    touchPoints: navigator.maxTouchPoints ?? 0,
  };
}

/** Human-readable label for admin approval UIs, derived from the device info blob. */
export function describeDevice(info: Partial<DeviceInfo> | null | undefined): string {
  if (!info?.userAgent) return "Unknown device";
  const ua = info.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Safari\//.test(ua) && !/Chrome/.test(ua)
        ? "Safari"
        : /Firefox\//.test(ua)
          ? "Firefox"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad|iOS/.test(ua)
        ? "iOS"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Unknown OS";
  return `${browser} on ${os}${info.isStandalone ? " (installed app)" : ""}`;
}
