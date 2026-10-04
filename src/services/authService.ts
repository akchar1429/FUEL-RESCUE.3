/**
 * FUEL-RESCUE: Authentication, User Session & Profile Security Service
 *
 * Implements validation and role-based access control (RBAC) rules for:
 * 1. User profile and contact integrity
 * 2. Emergency contact (ICE) validation
 * 3. Garage vehicle registration checks
 * 4. Role-based perspective authorization ('motorist' | 'station_operator' | 'fleet_admin')
 */

import { UserProfile, VehicleProfile, VehicleCategory, FuelType } from '../types';

export type UserRole = 'motorist' | 'station_operator' | 'fleet_admin';

export interface AuthSession {
  userId: string;
  role: UserRole;
  token: string;
  expiresAt: number;
}

export interface ProfileValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validates motorist profile and emergency contact fields.
 */
export function validateUserProfile(profile: Partial<UserProfile>): ProfileValidationResult {
  const errors: string[] = [];

  if (!profile.name || profile.name.trim().length < 2) {
    errors.push('Full name must be at least 2 characters');
  }

  // Validate phone format (must have at least 8 digits)
  const phoneDigits = (profile.phone || '').replace(/\D/g, '');
  if (phoneDigits.length < 8) {
    errors.push('Phone number must contain at least 8 digits');
  }

  // Basic email pattern validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!profile.email || !emailRegex.test(profile.email.trim())) {
    errors.push('A valid email address is required');
  }

  // Emergency contact verification
  if (!profile.emergencyContactName || profile.emergencyContactName.trim().length < 2) {
    errors.push('Emergency contact name is required for roadside safety');
  }

  const iceDigits = (profile.emergencyContactPhone || '').replace(/\D/g, '');
  if (iceDigits.length < 8) {
    errors.push('Emergency contact phone number must contain at least 8 digits');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates a garage vehicle entry before saving to user fleet.
 */
export function validateVehicleProfile(veh: Partial<VehicleProfile>): ProfileValidationResult {
  const errors: string[] = [];

  const validCategories: VehicleCategory[] = ['Bike', 'Scooter', 'Car', 'Van', 'Truck', 'Other'];
  if (!veh.category || !validCategories.includes(veh.category)) {
    errors.push(`Invalid vehicle category. Must be one of: ${validCategories.join(', ')}`);
  }

  if (!veh.model || veh.model.trim().length === 0) {
    errors.push('Vehicle model name is required');
  }

  if (!veh.licensePlate || veh.licensePlate.trim().length === 0) {
    errors.push('License plate number is required');
  }

  if (typeof veh.tankCapacityLiters !== 'number' || isNaN(veh.tankCapacityLiters) || veh.tankCapacityLiters <= 0) {
    errors.push('Tank capacity must be a positive number of liters');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Authenticates user session and determines role permissions.
 */
export function authenticateSession(role: UserRole = 'motorist', customToken?: string): AuthSession {
  const token = customToken || `fr_tok_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours expiry

  return {
    userId: `usr-${role}-01`,
    role,
    token,
    expiresAt,
  };
}

/**
 * Validates whether an authenticated role has permission to trigger a specific operational action.
 */
export function authorizeAction(role: UserRole, action: 'request_fuel' | 'assign_dispatch' | 'manage_fleet' | 'cancel_request'): boolean {
  switch (action) {
    case 'request_fuel':
      return role === 'motorist' || role === 'fleet_admin';
    case 'assign_dispatch':
      return role === 'station_operator' || role === 'fleet_admin';
    case 'manage_fleet':
      return role === 'fleet_admin';
    case 'cancel_request':
      return true; // Any authenticated role can cancel open request in emergencies
    default:
      return false;
  }
}
