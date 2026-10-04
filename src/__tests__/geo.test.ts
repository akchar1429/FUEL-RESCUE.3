import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { 
  calculateDistanceKm, 
  formatDistance, 
  formatCoordinates, 
  getGoogleMapsUrl, 
  generateSosShareText,
  LOCATION_PRESETS 
} from '../utils/geo';
import { LocationData } from '../types';

describe('Geo Utilities Unit Tests', () => {
  describe('calculateDistanceKm()', () => {
    it('returns 0 when start and end coordinates are identical', () => {
      const distance = calculateDistanceKm(12.9716, 77.5946, 12.9716, 77.5946);
      assert.strictEqual(distance, 0, 'Identical coordinates must yield exactly 0 km distance');
    });

    it('accurately computes short-range distance between two urban points', () => {
      // Known distance between Vidhana Soudha (12.9782, 77.6012) and Cubbon Park Metro (12.9716, 77.5946) is ~1.01 km
      const distance = calculateDistanceKm(12.9716, 77.5946, 12.9782, 77.6012);
      assert.strictEqual(typeof distance, 'number');
      assert.ok(distance > 0.95 && distance < 1.15, `Expected ~1.01 km, received ${distance} km`);
      // Verify rounding precision (2 decimal places)
      assert.strictEqual(Number(distance.toFixed(2)), distance);
    });

    it('accurately computes long-range transcontinental distance', () => {
      // London (51.5074, -0.1278) to Paris (48.8566, 2.3522) is approx 343 km
      const distance = calculateDistanceKm(51.5074, -0.1278, 48.8566, 2.3522);
      assert.ok(distance > 330 && distance < 360, `Expected ~343 km, received ${distance} km`);
    });

    it('correctly handles equator to pole distance edge case', () => {
      // Equator (0, 0) to North Pole (90, 0) is ~10007 km (a quarter of Earth's circumference)
      const distance = calculateDistanceKm(0, 0, 90, 0);
      assert.ok(distance > 9900 && distance < 10100, `Expected ~10007 km, received ${distance}`);
    });

    it('handles negative latitudes and longitudes (Southern and Western Hemispheres)', () => {
      // Rio de Janeiro (-22.9068, -43.1729) to Sydney (-33.8688, 151.2093)
      const distance = calculateDistanceKm(-22.9068, -43.1729, -33.8688, 151.2093);
      assert.ok(distance > 13000, `Inter-continental southern distance should exceed 13000 km, got ${distance}`);
    });
  });

  describe('formatDistance()', () => {
    it('formats distances under 1 km in meters rounded to nearest whole integer', () => {
      assert.strictEqual(formatDistance(0.45), '450 m');
      assert.strictEqual(formatDistance(0.05), '50 m');
      assert.strictEqual(formatDistance(0.001), '1 m');
      assert.strictEqual(formatDistance(0.0004), '0 m');
    });

    it('formats exact 0 km as 0 m', () => {
      assert.strictEqual(formatDistance(0), '0 m');
    });

    it('formats distances equal to or greater than 1 km in kilometers with one decimal place', () => {
      assert.strictEqual(formatDistance(1.0), '1.0 km');
      assert.strictEqual(formatDistance(3.42), '3.4 km');
      assert.strictEqual(formatDistance(3.48), '3.5 km');
      assert.strictEqual(formatDistance(12.0), '12.0 km');
      assert.strictEqual(formatDistance(150.78), '150.8 km');
    });
  });

  describe('formatCoordinates()', () => {
    it('formats positive coordinates with Northern (N) and Eastern (E) hemispheric notations', () => {
      const formatted = formatCoordinates(12.9716, 77.5946);
      assert.strictEqual(formatted, '12.97160° N, 77.59460° E');
    });

    it('formats negative coordinates with Southern (S) and Western (W) notations', () => {
      const formatted = formatCoordinates(-33.8688, -151.2093);
      assert.strictEqual(formatted, '33.86880° S, 151.20930° W');
    });

    it('formats equator and prime meridian (0, 0) correctly', () => {
      const formatted = formatCoordinates(0, 0);
      assert.strictEqual(formatted, '0.00000° N, 0.00000° E');
    });
  });

  describe('getGoogleMapsUrl()', () => {
    it('generates a valid, secure Google Maps search URL with given coordinates', () => {
      const url = getGoogleMapsUrl(12.9716, 77.5946);
      assert.strictEqual(url, 'https://www.google.com/maps/search/?api=1&query=12.9716,77.5946');
      assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
    });
  });

  describe('generateSosShareText()', () => {
    it('generates a complete, multi-line distress message with location, landmark, and navigation links', () => {
      const mockLocation: LocationData = {
        latitude: 12.9716,
        longitude: 77.5946,
        address: 'National Highway 48, Mile 84 Bypass',
        landmark: 'Toll Plaza South Exit 2km ahead',
      };

      const sosText = generateSosShareText(
        'Alex Mercer',
        'Yamaha MT-07 ABS',
        'KA-04-MT-7742',
        mockLocation,
        'Petrol 95 (5 Liters)'
      );

      assert.ok(sosText.includes('EMERGENCY DRY FUEL ALERT'), 'Must contain emergency header');
      assert.ok(sosText.includes('Alex Mercer'), 'Must contain rider name');
      assert.ok(sosText.includes('Yamaha MT-07 ABS (KA-04-MT-7742)'), 'Must contain vehicle model and plate');
      assert.ok(sosText.includes('Petrol 95 (5 Liters)'), 'Must contain fuel specification');
      assert.ok(sosText.includes('National Highway 48, Mile 84 Bypass'), 'Must contain address');
      assert.ok(sosText.includes('(Near Toll Plaza South Exit 2km ahead)'), 'Must contain landmark');
      assert.ok(sosText.includes('https://www.google.com/maps/search/?api=1&query=12.9716,77.5946'), 'Must contain Google Maps URL');
    });

    it('generates a valid message when landmark is omitted', () => {
      const mockLocationWithoutLandmark: LocationData = {
        latitude: 12.9716,
        longitude: 77.5946,
        address: 'MG Road Junction',
      };

      const sosText = generateSosShareText(
        'Priya Sharma',
        'Honda Activa 6G',
        'KA-01-AB-1234',
        mockLocationWithoutLandmark,
        'Petrol 91 (2 Liters)'
      );

      assert.ok(!sosText.includes('(Near undefined)'), 'Must not display undefined landmark');
      assert.ok(sosText.includes('MG Road Junction'), 'Must contain address');
    });
  });

  describe('LOCATION_PRESETS', () => {
    it('contains realistic emergency test scenarios with valid coordinates and addresses', () => {
      assert.ok(LOCATION_PRESETS.length >= 3, 'Must provide at least 3 roadside scenario presets');
      LOCATION_PRESETS.forEach((preset) => {
        assert.ok(preset.name, 'Preset must have a descriptive title');
        assert.ok(preset.desc, 'Preset must have a description');
        assert.ok(typeof preset.data.latitude === 'number', 'Latitude must be a valid number');
        assert.ok(typeof preset.data.longitude === 'number', 'Longitude must be a valid number');
        assert.ok(preset.data.address.length > 0, 'Address must not be empty');
      });
    });
  });
});
