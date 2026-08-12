export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface GeofenceResult {
  distanceMeters: number;
  withinFence: boolean;
  radiusMeters: number;
}

/** Haversine great-circle distance in meters. Mirrors the PostGIS ST_Distance
 *  server-side calculation closely enough for UI purposes — the server RPC
 *  (public.distance_to_office) is always the authority that actually gates
 *  check-in/out, this is only for the live "you are Xm away" indicator. */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function evaluateGeofence(
  current: { latitude: number; longitude: number },
  office: { latitude: number; longitude: number; radius_meters: number }
): GeofenceResult {
  const distanceMeters = haversineDistanceMeters(
    current.latitude,
    current.longitude,
    office.latitude,
    office.longitude
  );
  return {
    distanceMeters,
    withinFence: distanceMeters <= office.radius_meters,
    radiusMeters: office.radius_meters,
  };
}

/** Initial bearing in degrees (0 = north, clockwise) from point 1 to point 2. */
export function bearingDegrees(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(2)}km`;
}

export class GeolocationError extends Error {
  code: "PERMISSION_DENIED" | "POSITION_UNAVAILABLE" | "TIMEOUT" | "UNSUPPORTED";
  constructor(code: GeolocationError["code"], message: string) {
    super(message);
    this.code = code;
    this.name = "GeolocationError";
  }
}

export function getCurrentPosition(
  options: PositionOptions = { enableHighAccuracy: true, timeout: 15_000, maximumAge: 5_000 }
): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new GeolocationError("UNSUPPORTED", "Geolocation is not supported on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      (err) => reject(mapGeolocationPositionError(err)),
      options
    );
  });
}

export function watchPosition(
  onUpdate: (coords: Coordinates) => void,
  onError: (err: GeolocationError) => void,
  options: PositionOptions = { enableHighAccuracy: true, timeout: 20_000, maximumAge: 10_000 }
): () => void {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    onError(new GeolocationError("UNSUPPORTED", "Geolocation is not supported on this device."));
    return () => {};
  }
  const watchId = navigator.geolocation.watchPosition(
    (position) =>
      onUpdate({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      }),
    (err) => onError(mapGeolocationPositionError(err)),
    options
  );
  return () => navigator.geolocation.clearWatch(watchId);
}

function mapGeolocationPositionError(err: GeolocationPositionError): GeolocationError {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return new GeolocationError(
        "PERMISSION_DENIED",
        "Location access denied. Enable location permission for this app to check in/out."
      );
    case err.POSITION_UNAVAILABLE:
      return new GeolocationError("POSITION_UNAVAILABLE", "Unable to determine your location.");
    case err.TIMEOUT:
      return new GeolocationError("TIMEOUT", "Location request timed out. Try again.");
    default:
      return new GeolocationError("POSITION_UNAVAILABLE", "Unknown location error.");
  }
}
