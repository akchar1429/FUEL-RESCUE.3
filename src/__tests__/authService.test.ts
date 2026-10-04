import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { 
  validateUserProfile, 
  validateVehicleProfile, 
  authenticateSession, 
  authorizeAction 
} from '../services/authService';
import { UserProfile, VehicleProfile } from '../types';

describe('Authentication & Profile Service Unit Tests', () => {
  const validProfile: UserProfile = {
    name: 'Alex Mercer',
    phone: '+1 (555) 234-5678',
    email: 'alex.mercer@roadway.net',
    emergencyContactName: 'Elena Vance',
    emergencyContactPhone: '+1 (555) 890-1234',
    emergencyContactRelation: 'Spouse',
    savedVehicles: [],
    savedAddresses: [],
  };

  describe('validateUserProfile()', () => {
    it('validates a complete, correctly formatted user profile', () => {
      const result = validateUserProfile(validProfile);
      assert.strictEqual(result.isValid, true);
      assert.strictEqual(result.errors.length, 0);
    });

    it('rejects short or empty names', () => {
      const result = validateUserProfile({ ...validProfile, name: 'A' });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Full name must be at least 2 characters')));
    });

    it('rejects phone numbers with fewer than 8 digits', () => {
      const result = validateUserProfile({ ...validProfile, phone: '1234' });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('at least 8 digits')));
    });

    it('rejects invalid email formats', () => {
      const result = validateUserProfile({ ...validProfile, email: 'not-an-email' });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('valid email address')));
    });

    it('rejects missing or empty emergency contact information', () => {
      const result = validateUserProfile({ 
        ...validProfile, 
        emergencyContactName: '', 
        emergencyContactPhone: '' 
      });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Emergency contact name is required')));
    });
  });

  describe('validateVehicleProfile()', () => {
    const validVehicle: VehicleProfile = {
      id: 'veh-test-01',
      category: 'Bike',
      make: 'Yamaha',
      model: 'MT-07 ABS',
      licensePlate: 'KA-04-MT-7742',
      fuelType: 'Petrol 95',
      tankCapacityLiters: 14,
    };

    it('validates a properly specified vehicle profile', () => {
      const result = validateVehicleProfile(validVehicle);
      assert.strictEqual(result.isValid, true);
      assert.strictEqual(result.errors.length, 0);
    });

    it('rejects unsupported vehicle categories', () => {
      const result = validateVehicleProfile({ ...validVehicle, category: 'Aircraft' as any });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Invalid vehicle category')));
    });

    it('rejects empty license plates and vehicle models', () => {
      const result = validateVehicleProfile({ ...validVehicle, model: '', licensePlate: '  ' });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Vehicle model name is required')));
      assert.ok(result.errors.some((e) => e.includes('License plate number is required')));
    });

    it('rejects non-positive tank capacities', () => {
      const result = validateVehicleProfile({ ...validVehicle, tankCapacityLiters: 0 });
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('positive number of liters')));
    });
  });

  describe('authenticateSession() & authorizeAction()', () => {
    it('creates an authenticated session with token and future expiration', () => {
      const session = authenticateSession('motorist');
      assert.strictEqual(session.role, 'motorist');
      assert.ok(session.token.startsWith('fr_tok_'));
      assert.ok(session.expiresAt > Date.now());
    });

    it('correctly authorizes role permissions', () => {
      // Motorist can request fuel and cancel, but cannot assign dispatch or manage fleet
      assert.strictEqual(authorizeAction('motorist', 'request_fuel'), true);
      assert.strictEqual(authorizeAction('motorist', 'cancel_request'), true);
      assert.strictEqual(authorizeAction('motorist', 'assign_dispatch'), false);
      assert.strictEqual(authorizeAction('motorist', 'manage_fleet'), false);

      // Station operator can assign dispatch and cancel, but cannot manage fleet
      assert.strictEqual(authorizeAction('station_operator', 'assign_dispatch'), true);
      assert.strictEqual(authorizeAction('station_operator', 'cancel_request'), true);
      assert.strictEqual(authorizeAction('station_operator', 'manage_fleet'), false);

      // Fleet admin has all permissions
      assert.strictEqual(authorizeAction('fleet_admin', 'request_fuel'), true);
      assert.strictEqual(authorizeAction('fleet_admin', 'assign_dispatch'), true);
      assert.strictEqual(authorizeAction('fleet_admin', 'manage_fleet'), true);
    });
  });
});
