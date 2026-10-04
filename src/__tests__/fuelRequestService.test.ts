import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { 
  validateFuelRequestInput, 
  isValidCoordinate,
  createEmergencyFuelRequest, 
  transitionRequestStatus, 
  CreateFuelRequestInput 
} from '../services/fuelRequestService';
import { mockStations } from '../data/mockStations';
import { DEFAULT_USER_PROFILE } from '../data/mockUserData';
import { FuelAlert, DispatchUnit } from '../types';

describe('Fuel Request Service & Lifecycle Unit Tests', () => {
  const validPayload: CreateFuelRequestInput = {
    vehicleCategory: 'Bike',
    vehicleModel: 'Yamaha MT-07 ABS',
    licensePlate: 'KA-04-MT-7742',
    fuelType: 'Petrol 95',
    quantityLiters: 5,
    location: {
      latitude: 12.9716,
      longitude: 77.5946,
      address: 'NH-48 Expressway Mile 84 Bypass',
      landmark: 'Near Toll Plaza South',
    },
    paymentMethod: 'card_on_delivery',
  };

  describe('validateFuelRequestInput()', () => {
    it('passes for a fully valid emergency request input payload', () => {
      const result = validateFuelRequestInput(validPayload);
      assert.strictEqual(result.isValid, true);
      assert.strictEqual(result.errors.length, 0);
    });

    it('rejects fuel quantity below minimum delivery threshold (< 1.0L)', () => {
      const result = validateFuelRequestInput({ ...validPayload, quantityLiters: 0.5 });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('at least 1.0 liter')));
    });

    it('rejects fuel quantity exceeding portable canister maximum (> 20.0L)', () => {
      const result = validateFuelRequestInput({ ...validPayload, quantityLiters: 25.0 });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('cannot exceed 20.0 liters')));
    });

    it('rejects non-numeric or NaN fuel volume', () => {
      const result = validateFuelRequestInput({ ...validPayload, quantityLiters: NaN });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('valid number')));
    });

    it('rejects invalid or unsupported fuel grades', () => {
      const result = validateFuelRequestInput({ ...validPayload, fuelType: 'Kerosene' as any });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Invalid fuel grade')));
    });

    it('rejects empty or whitespace-only vehicle models and plates', () => {
      const result = validateFuelRequestInput({ 
        ...validPayload, 
        vehicleModel: '   ', 
        licensePlate: '' 
      });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Vehicle model is required')));
      assert.ok(result.errors.some((e) => e.includes('License plate registration number is required')));
    });

    it('rejects out-of-bounds geographic coordinates', () => {
      // Invalid latitude (95 > 90)
      const invalidLat = validateFuelRequestInput({
        ...validPayload,
        location: { ...validPayload.location, latitude: 95.0 },
      });
      assert.strictEqual(invalidLat.isValid, false);
      assert.ok(invalidLat.errors.some((e) => e.includes('latitude')));

      // Invalid longitude (-190 < -180)
      const invalidLng = validateFuelRequestInput({
        ...validPayload,
        location: { ...validPayload.location, longitude: -190.0 },
      });
      assert.strictEqual(invalidLng.isValid, false);
      assert.ok(invalidLng.errors.some((e) => e.includes('longitude')));
    });

    it('rejects invalid payment methods', () => {
      const result = validateFuelRequestInput({ ...validPayload, paymentMethod: 'crypto_token' as any });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Payment method must be one of')));
    });
  });

  describe('isValidCoordinate()', () => {
    it('returns true for standard terrestrial coordinate pairs', () => {
      assert.strictEqual(isValidCoordinate(12.9716, 77.5946), true);
      assert.strictEqual(isValidCoordinate(0, 0), true);
      assert.strictEqual(isValidCoordinate(90, 180), true);
      assert.strictEqual(isValidCoordinate(-90, -180), true);
    });

    it('returns false for invalid, NaN, or out-of-bounds values', () => {
      assert.strictEqual(isValidCoordinate(90.1, 0), false);
      assert.strictEqual(isValidCoordinate(0, 180.1), false);
      assert.strictEqual(isValidCoordinate(NaN, 77), false);
      assert.strictEqual(isValidCoordinate(12, NaN), false);
    });
  });

  describe('createEmergencyFuelRequest()', () => {
    it('successfully initializes a FuelAlert with valid ID, timestamp, and itemized payment', () => {
      const station = mockStations[0];
      const alert = createEmergencyFuelRequest(validPayload, DEFAULT_USER_PROFILE, station, 4.0);

      assert.ok(alert.id.startsWith('FR-'), 'Alert ID must begin with FR-');
      assert.strictEqual(alert.status, 'alert_sent', 'New alert must start in alert_sent status');
      assert.strictEqual(alert.severity, 'critical_dry');
      assert.strictEqual(alert.targetStationId, station.id);
      assert.strictEqual(alert.requestedFuelLiters, 5);

      // Verify payment calculation
      assert.ok(alert.payment, 'Payment breakdown required');
      const expectedFuelCost = Number((5 * (station.fuelPrices['Petrol 95'] || 106.80)).toFixed(2));
      assert.strictEqual(alert.payment.fuelCost, expectedFuelCost);
      assert.strictEqual(alert.payment.serviceFee, 50.0);
      assert.strictEqual(alert.payment.currency, 'INR');
      assert.strictEqual(alert.payment.isPaid, false);
    });

    it('throws when payload has validation errors', () => {
      assert.throws(
        () => createEmergencyFuelRequest({ ...validPayload, quantityLiters: 0 }, DEFAULT_USER_PROFILE, mockStations[0]),
        /Fuel request validation failed/
      );
    });
  });

  describe('transitionRequestStatus() - Lifecycle Finite State Machine', () => {
    it('allows legitimate progression through all mission stages', () => {
      let alert = createEmergencyFuelRequest(validPayload, DEFAULT_USER_PROFILE, mockStations[0]);
      assert.strictEqual(alert.status, 'alert_sent');

      // 1. Station acknowledges
      alert = transitionRequestStatus(alert, 'acknowledged_by_station');
      assert.strictEqual(alert.status, 'acknowledged_by_station');
      assert.ok(alert.acknowledgedAt);

      // 2. Dispatch unit assigned
      const testUnit: DispatchUnit = mockStations[0].dispatchUnits[0];
      alert = transitionRequestStatus(alert, 'dispatch_assigned', { assignedUnit: testUnit });
      assert.strictEqual(alert.status, 'dispatch_assigned');
      assert.strictEqual(alert.assignedUnit?.id, testUnit.id);
      assert.ok(alert.dispatchedAt);

      // 3. Driver en route
      alert = transitionRequestStatus(alert, 'en_route');
      assert.strictEqual(alert.status, 'en_route');

      // 4. Driver arrived at stranded vehicle
      alert = transitionRequestStatus(alert, 'arrived');
      assert.strictEqual(alert.status, 'arrived');
      assert.ok(alert.arrivedAt);

      // 5. Refueling in progress
      alert = transitionRequestStatus(alert, 'refueling_in_progress');
      assert.strictEqual(alert.status, 'refueling_in_progress');

      // 6. Mission completed
      alert = transitionRequestStatus(alert, 'completed');
      assert.strictEqual(alert.status, 'completed');
      assert.ok(alert.resolvedAt);
      assert.strictEqual(alert.payment?.isPaid, true, 'Payment must be marked as paid upon completion');
    });

    it('allows emergency cancellation from any active status', () => {
      let alert = createEmergencyFuelRequest(validPayload, DEFAULT_USER_PROFILE, mockStations[0]);
      alert = transitionRequestStatus(alert, 'acknowledged_by_station');

      const cancelled = transitionRequestStatus(alert, 'cancelled');
      assert.strictEqual(cancelled.status, 'cancelled');
    });

    it('throws error when attempting an illegal out-of-order transition (e.g. alert_sent directly to completed)', () => {
      const alert = createEmergencyFuelRequest(validPayload, DEFAULT_USER_PROFILE, mockStations[0]);

      assert.throws(
        () => transitionRequestStatus(alert, 'completed'),
        /Illegal status transition: Cannot transition mission from 'alert_sent' to 'completed'/
      );
    });

    it('throws error when attempting to transition an already completed or cancelled mission (Terminal states)', () => {
      let alert = createEmergencyFuelRequest(validPayload, DEFAULT_USER_PROFILE, mockStations[0]);
      alert = transitionRequestStatus(alert, 'cancelled');

      assert.throws(
        () => transitionRequestStatus(alert, 'en_route'),
        /Terminal state/
      );
    });
  });
});
