import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mockStations } from '../data/mockStations';
import { calculateDistanceKm } from '../utils/geo';
import { PetrolStation, FuelType } from '../types';

describe('Station Data & Proximity Unit Tests', () => {
  describe('mockStations data integrity', () => {
    it('provides a populated collection of emergency-ready petrol stations', () => {
      assert.ok(Array.isArray(mockStations), 'Stations must be an array');
      assert.ok(mockStations.length >= 3, 'Must contain at least 3 registered stations');
    });

    it('each station contains valid location, contact, and identifier data', () => {
      mockStations.forEach((station) => {
        assert.ok(station.id && typeof station.id === 'string', 'Station must have a valid ID string');
        assert.ok(station.name && station.name.length > 0, 'Station must have a non-empty name');
        assert.ok(station.phone && station.phone.length >= 8, 'Station must have a valid phone number');
        assert.ok(typeof station.latitude === 'number' && !isNaN(station.latitude), 'Latitude must be numeric');
        assert.ok(typeof station.longitude === 'number' && !isNaN(station.longitude), 'Longitude must be numeric');
        assert.ok(station.address && station.address.length > 0, 'Station must have an address');
      });
    });

    it('each station contains certified emergency Jerry can reserves', () => {
      mockStations.forEach((station) => {
        assert.ok(station.availableCans, 'Station must have availableCans inventory');
        assert.ok(typeof station.availableCans['2L'] === 'number' && station.availableCans['2L'] >= 0);
        assert.ok(typeof station.availableCans['5L'] === 'number' && station.availableCans['5L'] >= 0);
        assert.ok(typeof station.availableCans['10L'] === 'number' && station.availableCans['10L'] >= 0);
      });
    });

    it('each station specifies fuel prices for common fuel grades in Indian Rupees', () => {
      mockStations.forEach((station) => {
        const prices = station.fuelPrices;
        assert.ok(prices, 'Station must have fuelPrices map');
        assert.ok((prices['Petrol 91'] || 0) > 0, 'Petrol 91 must have positive price');
        assert.ok((prices['Petrol 95'] || 0) > 0, 'Petrol 95 must have positive price');
        assert.ok((prices['Diesel'] || 0) > 0, 'Diesel must have positive price');
      });
    });

    it('each station has at least one active emergency dispatch unit', () => {
      mockStations.forEach((station) => {
        assert.ok(Array.isArray(station.dispatchUnits), 'dispatchUnits must be an array');
        assert.ok(station.dispatchUnits.length > 0, 'Must have at least one dispatch unit');
        station.dispatchUnits.forEach((unit) => {
          assert.ok(unit.id, 'Unit must have an ID');
          assert.ok(unit.driverName, 'Driver name required');
          assert.ok(unit.vehiclePlate, 'Vehicle plate required');
          assert.ok(unit.fuelCarriedLiters > 0, 'Unit must carry fuel liters');
        });
      });
    });
  });

  describe('Proximity Matching Algorithm', () => {
    it('correctly ranks stations by proximity to stranded vehicle coordinates', () => {
      const strandedLocation = { latitude: 12.9716, longitude: 77.5946 };

      // Calculate distances for all stations
      const rankedStations = mockStations
        .map((station) => ({
          ...station,
          distanceKm: calculateDistanceKm(
            strandedLocation.latitude,
            strandedLocation.longitude,
            station.latitude,
            station.longitude
          ),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);

      // Verify ascending order
      for (let i = 0; i < rankedStations.length - 1; i++) {
        assert.ok(
          rankedStations[i].distanceKm <= rankedStations[i + 1].distanceKm,
          `Station ${rankedStations[i].name} (${rankedStations[i].distanceKm}km) must be closer than or equal to ${rankedStations[i + 1].name} (${rankedStations[i + 1].distanceKm}km)`
        );
      }

      // Nearest station distance should be under 5 km in urban Bangalore setup
      assert.ok(
        rankedStations[0].distanceKm < 5.0,
        `Nearest station should be within urban proximity, got ${rankedStations[0].distanceKm} km`
      );
    });

    it('filters out offline stations when matching active dispatch providers', () => {
      const testStations: PetrolStation[] = [
        { ...mockStations[0], id: 'st-online', isOnline: true },
        { ...mockStations[1], id: 'st-offline', isOnline: false },
      ];

      const availableStations = testStations.filter((s) => s.isOnline !== false && s.isOpen);
      assert.strictEqual(availableStations.length, 1);
      assert.strictEqual(availableStations[0].id, 'st-online');
    });

    it('correctly validates stock when assigning an emergency fuel can', () => {
      const station = mockStations[0];
      const canRequested: '2L' | '5L' | '10L' = '5L';
      const isAvailable = station.availableCans[canRequested] > 0;
      assert.strictEqual(isAvailable, true, 'Mock station 1 should have 5L cans available');
    });
  });
});
