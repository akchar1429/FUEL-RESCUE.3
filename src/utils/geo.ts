import { LocationData } from '../types';

/**
 * Calculates the great-circle distance between two geographic coordinates on Earth
 * using the spherical Haversine formula.
 *
 * Mathematical Formula:
 *   a = sin²(Δφ/2) + cos(φ1) ⋅ cos(φ2) ⋅ sin²(Δλ/2)
 *   c = 2 ⋅ atan2( √a, √(1−a) )
 *   d = R ⋅ c
 * where R = 6371 km (mean radius of Earth).
 *
 * @param lat1 Latitude of point 1 in decimal degrees
 * @param lon1 Longitude of point 1 in decimal degrees
 * @param lat2 Latitude of point 2 in decimal degrees
 * @param lon2 Longitude of point 2 in decimal degrees
 * @returns Distance in kilometers rounded to two decimal places
 *
 * @example
 * ```ts
 * const dist = calculateDistanceKm(12.9716, 77.5946, 12.9782, 77.6012);
 * // returns ~1.01 km
 * ```
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (lat1 === lat2 && lon1 === lon2) return 0;
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Formats a distance in kilometers to a human-readable string.
 * Displays meters if distance is under 1.0 km, or kilometers with 1 decimal place otherwise.
 *
 * @param km Distance in kilometers
 * @returns Formatted string (e.g. "450 m" or "3.4 km")
 */
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Formats latitude and longitude numbers into standard nautical GPS coordinate notation.
 *
 * @param lat Latitude in decimal degrees
 * @param lng Longitude in decimal degrees
 * @returns Formatted coordinates (e.g. "12.97160° N, 77.59460° E")
 */
export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

/**
 * Generates an accessible Google Maps query URL pointing directly to the given GPS coordinates.
 *
 * @param lat Latitude
 * @param lng Longitude
 * @returns Direct Google Maps web hyperlink
 */
export function getGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/**
 * Generates a pre-formatted emergency dispatch text suitable for WhatsApp, SMS, or direct radio transmission.
 *
 * @param riderName Full name of rider
 * @param bikeModel Vehicle make and model
 * @param plate Registration plate
 * @param location Stranded GPS and road location
 * @param fuelNeeded Fuel grade and volume requested
 * @returns Multi-line distress message text
 */
export function generateSosShareText(
  riderName: string,
  bikeModel: string,
  plate: string,
  location: LocationData,
  fuelNeeded: string
): string {
  const gmaps = getGoogleMapsUrl(location.latitude, location.longitude);
  return `🚨 EMERGENCY DRY FUEL ALERT 🚨
Rider: ${riderName}
Vehicle: ${bikeModel} (${plate})
Status: Out of fuel (Dry Tank)
Fuel Needed: ${fuelNeeded}
Location: ${location.address} ${location.landmark ? `(Near ${location.landmark})` : ''}
Coordinates: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}
Live Map: ${gmaps}`;
}

/**
 * Realistic geographical roadside presets for testing emergency scenarios across various terrains.
 */
export const LOCATION_PRESETS: { name: string; desc: string; data: LocationData }[] = [
  {
    name: 'NH-48 Highway Km 84 (Expressway Outskirt)',
    desc: 'Bypass exit 12, near milestone 84. Low pedestrian traffic.',
    data: {
      latitude: 12.9716,
      longitude: 77.5946,
      accuracy: 8,
      address: 'National Highway 48, Mile 84 Bypass',
      landmark: 'Toll Plaza South Exit 2km ahead',
      roadName: 'NH-48 Expressway',
      speed: 0,
      heading: 45,
    },
  },
  {
    name: 'Metro Ring Road Crossway',
    desc: 'Outer Ring junction, shoulder lane breakdown.',
    data: {
      latitude: 12.9279,
      longitude: 77.6271,
      accuracy: 12,
      address: 'Outer Ring Road, 14th Main Cross',
      landmark: 'Opposite Tech Hub Gate 3',
      roadName: 'Outer Ring Road',
      speed: 0,
      heading: 180,
    },
  },
  {
    name: 'Hills Pass Mountain Road',
    desc: 'Remote hairpin curve 9, isolated route.',
    data: {
      latitude: 13.0358,
      longitude: 77.5970,
      accuracy: 25,
      address: 'Valley View Pass Road, Curve 9',
      landmark: 'Scenic Overlook Point #2',
      roadName: 'Valley Ghat Road',
      speed: 0,
      heading: 90,
    },
  },
];
