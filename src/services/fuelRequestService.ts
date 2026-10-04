/**
 * FUEL-RESCUE: Emergency Fuel Request Dispatch & Lifecycle Service
 *
 * Encapsulates core business rules for:
 * 1. Roadside emergency request validation (volume, fuel grade, coordinates, plate)
 * 2. Fuel request creation with deterministic ID and itemized billing calculations
 * 3. Finite State Machine (FSM) enforcing valid dispatch lifecycle status transitions
 * 4. Spatial coordinate verification and boundary enforcement
 */

import { 
  FuelAlert, 
  FuelType, 
  VehicleCategory, 
  PaymentMethod, 
  LocationData, 
  DispatchStatus, 
  DispatchUnit, 
  PetrolStation, 
  UserProfile 
} from '../types';

export interface CreateFuelRequestInput {
  vehicleCategory: VehicleCategory;
  vehicleModel: string;
  licensePlate: string;
  fuelType: FuelType;
  quantityLiters: number;
  location: LocationData;
  paymentMethod: PaymentMethod;
  targetStationId?: string;
  targetStationName?: string;
  operatorNotes?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validates emergency fuel request parameters.
 * Enforces strict input validation to prevent invalid dispatches.
 */
export function validateFuelRequestInput(input: Partial<CreateFuelRequestInput>): ValidationResult {
  const errors: string[] = [];

  // 1. Quantity validation: Must be between 1L and 20L
  if (typeof input.quantityLiters !== 'number' || isNaN(input.quantityLiters)) {
    errors.push('Fuel quantity must be a valid number');
  } else if (input.quantityLiters < 1.0) {
    errors.push('Fuel quantity must be at least 1.0 liter');
  } else if (input.quantityLiters > 20.0) {
    errors.push('Fuel quantity cannot exceed 20.0 liters for mobile jerry-can delivery');
  }

  // 2. Fuel grade validation
  const validFuelTypes: FuelType[] = ['Petrol 91', 'Petrol 95', 'Premium Unleaded', 'Diesel', 'Electric EV'];
  if (!input.fuelType || !validFuelTypes.includes(input.fuelType)) {
    errors.push(`Invalid fuel grade. Must be one of: ${validFuelTypes.join(', ')}`);
  }

  // 3. Vehicle profile validation
  if (!input.vehicleModel || input.vehicleModel.trim().length === 0) {
    errors.push('Vehicle model is required');
  }
  if (!input.licensePlate || input.licensePlate.trim().length === 0) {
    errors.push('License plate registration number is required');
  }

  // 4. GPS & Location validation
  if (!input.location) {
    errors.push('Stranded GPS location payload is required');
  } else {
    const { latitude, longitude, address } = input.location;
    if (typeof latitude !== 'number' || isNaN(latitude) || latitude < -90 || latitude > 90) {
      errors.push('Valid latitude in decimal degrees (-90 to +90) is required');
    }
    if (typeof longitude !== 'number' || isNaN(longitude) || longitude < -180 || longitude > 180) {
      errors.push('Valid longitude in decimal degrees (-180 to +180) is required');
    }
    if (!address || address.trim().length === 0) {
      errors.push('Street address or highway section description is required');
    }
  }

  // 5. Payment method validation
  const validPaymentMethods: PaymentMethod[] = ['cash_on_delivery', 'card_on_delivery', 'upi_digital'];
  if (!input.paymentMethod || !validPaymentMethods.includes(input.paymentMethod)) {
    errors.push(`Payment method must be one of: ${validPaymentMethods.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates coordinate pair integrity (WGS 84).
 */
export function isValidCoordinate(latitude: number, longitude: number): boolean {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return false;
  if (isNaN(latitude) || isNaN(longitude)) return false;
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

/**
 * Computes transparent pricing in Indian Rupees (INR ₹).
 */
export function computeItemizedPricing(params: {
  liters: number;
  pricePerLiter: number;
  distanceKm?: number;
}) {
  const { liters, pricePerLiter, distanceKm = 3.0 } = params;
  const fuelCost = Number((liters * pricePerLiter).toFixed(2));
  // Base delivery fee ₹150 + ₹25/km beyond 5km radius
  const deliveryFee = Number(Math.max(150.0, Math.round(distanceKm * 25.0)).toFixed(2));
  const serviceFee = 50.0; // 24/7 platform support & GPS telemetry tracking fee
  const totalAmount = Number((fuelCost + deliveryFee + serviceFee).toFixed(2));

  return {
    fuelCost,
    deliveryFee,
    serviceFee,
    totalAmount,
    currency: 'INR',
    symbol: '₹',
  };
}

/**
 * Creates a validated emergency FuelAlert record ready for broadcast to the dispatch network.
 */
export function createEmergencyFuelRequest(
  input: CreateFuelRequestInput,
  user: UserProfile,
  targetStation: PetrolStation,
  distanceKm: number = 3.0
): FuelAlert {
  const validation = validateFuelRequestInput(input);
  if (!validation.isValid) {
    throw new Error(`Fuel request validation failed: ${validation.errors.join('; ')}`);
  }

  const pricePerLiter = targetStation.fuelPrices[input.fuelType] || 106.80;
  const pricing = computeItemizedPricing({
    liters: input.quantityLiters,
    pricePerLiter,
    distanceKm,
  });

  const requestId = `FR-${Date.now().toString().slice(-6)}`;
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return {
    id: requestId,
    bikeId: `bike-${Date.now()}`,
    riderName: user.name || 'Stranded Motorist',
    riderPhone: user.phone || '+1 (555) 000-0000',
    riderEmail: user.email,
    bikeModel: input.vehicleModel.trim(),
    licensePlate: input.licensePlate.trim().toUpperCase(),
    vehicleCategory: input.vehicleCategory,
    fuelType: input.fuelType,
    requestedFuelLiters: input.quantityLiters,
    location: input.location,
    timestamp,
    severity: 'critical_dry',
    status: 'alert_sent',
    targetStationId: targetStation.id,
    targetStationName: targetStation.name,
    payment: {
      fuelCost: pricing.fuelCost,
      deliveryFee: pricing.deliveryFee,
      serviceFee: pricing.serviceFee,
      totalAmount: pricing.totalAmount,
      paymentMethod: input.paymentMethod,
      isPaid: false,
      currency: 'INR',
    },
    messages: [
      {
        id: `msg-${Date.now()}-1`,
        sender: 'system',
        senderName: 'FUEL-RESCUE Core Dispatch',
        text: `🚨 EMERGENCY RESCUE CREATED: ${input.quantityLiters}L of ${input.fuelType} requested for ${input.vehicleModel} (${input.licensePlate}). Transmitting to ${targetStation.name}.`,
        timestamp,
      },
    ],
  };
}

/**
 * Valid Dispatch Status Transitions (Finite State Machine):
 * Ensures roadside mission stages can only progress along legitimate chronological paths.
 */
const VALID_TRANSITIONS: Record<DispatchStatus, DispatchStatus[]> = {
  idle: ['alert_sent', 'cancelled'],
  alert_sent: ['acknowledged_by_station', 'cancelled'],
  searching_provider: ['acknowledged_by_station', 'cancelled'],
  acknowledged_by_station: ['dispatch_assigned', 'cancelled'],
  dispatch_assigned: ['en_route', 'cancelled'],
  en_route: ['arrived', 'cancelled'],
  arrived: ['refueling_in_progress', 'completed', 'cancelled'],
  refueling_in_progress: ['completed', 'cancelled'],
  completed: [], // Terminal state
  cancelled: [], // Terminal state
};

/**
 * Transitions an emergency ticket to a new lifecycle state, enforcing FSM rules.
 */
export function transitionRequestStatus(
  alert: FuelAlert,
  nextStatus: DispatchStatus,
  options?: {
    assignedUnit?: DispatchUnit;
    operatorNote?: string;
  }
): FuelAlert {
  const allowed = VALID_TRANSITIONS[alert.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new Error(
      `Illegal status transition: Cannot transition mission from '${alert.status}' to '${nextStatus}'. Allowed transitions: ${allowed.join(', ') || 'None (Terminal state)'}`
    );
  }

  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const updated: FuelAlert = {
    ...alert,
    status: nextStatus,
  };

  if (nextStatus === 'acknowledged_by_station') {
    updated.acknowledgedAt = timestamp;
  } else if (nextStatus === 'dispatch_assigned') {
    updated.dispatchedAt = timestamp;
    if (options?.assignedUnit) {
      updated.assignedUnit = options.assignedUnit;
    }
  } else if (nextStatus === 'arrived') {
    updated.arrivedAt = timestamp;
  } else if (nextStatus === 'completed') {
    updated.resolvedAt = timestamp;
    if (updated.payment) {
      updated.payment.isPaid = true;
    }
  }

  if (options?.operatorNote) {
    updated.operatorNotes = options.operatorNote;
  }

  return updated;
}
