/**
 * FUEL-RESCUE: Emergency Fuel Assistance Platform - Data Model Schema
 *
 * Comprehensive TypeScript data contracts representing on-demand roadside fuel rescue,
 * IoT motorcycle/car telemetry, emergency dispatch fleet, station infrastructure,
 * user profiles, and transaction records.
 */

/**
 * Supported fuel types for vehicle tanks and mobile emergency dispenser cans.
 */
export type FuelType = 'Petrol 91' | 'Petrol 95' | 'Premium Unleaded' | 'Diesel' | 'Electric EV';

/**
 * Vehicle classification supported by FUEL-RESCUE fleet.
 */
export type VehicleCategory = 'Bike' | 'Scooter' | 'Car' | 'Van' | 'Truck' | 'Other';

/**
 * Severity lifecycle state of an alert.
 */
export type AlertSeverity = 'critical_dry' | 'low_reserve' | 'refueled' | 'resolved';

/**
 * Discrete lifecycle states of an emergency fuel dispatch mission.
 * Transitions chronologically from 'alert_sent' through 'completed'.
 */
export type DispatchStatus = 
  | 'idle'
  | 'alert_sent'
  | 'searching_provider'
  | 'acknowledged_by_station'
  | 'dispatch_assigned'
  | 'en_route'
  | 'arrived'
  | 'refueling_in_progress'
  | 'completed'
  | 'cancelled';

/**
 * Supported payment methods for emergency roadside delivery.
 */
export type PaymentMethod = 'cash_on_delivery' | 'card_on_delivery' | 'upi_digital';

/**
 * Geographic location payload capturing GPS coordinates, geocoded street address,
 * and roadside orientation telemetry.
 */
export interface LocationData {
  /** Latitude in decimal degrees (WGS 84) */
  latitude: number;
  /** Longitude in decimal degrees (WGS 84) */
  longitude: number;
  /** Estimated horizontal accuracy in meters (optional) */
  accuracy?: number;
  /** Human-readable street address or highway section */
  address: string;
  /** Prominent nearby landmark or mile marker for field drivers */
  landmark?: string;
  /** Formal highway or arterial route name (e.g. NH-48) */
  roadName?: string;
  /** Compass orientation of vehicle in degrees [0 - 360] */
  heading?: number;
  /** Current speed in km/h (0 when stranded) */
  speed?: number;
}

/**
 * Vehicle profile model.
 */
export interface VehicleProfile {
  id: string;
  category: VehicleCategory;
  make: string;
  model: string;
  licensePlate: string;
  fuelType: FuelType;
  tankCapacityLiters: number;
  color?: string;
  isDefault?: boolean;
}

/**
 * Real-time telemetry broadcast by the bike's/vehicle's on-board IoT sensor.
 */
export interface BikeTelemetry {
  bikeId: string;
  model: string;
  licensePlate: string;
  ownerName: string;
  ownerPhone: string;
  fuelType: FuelType;
  tankCapacityLiters: number;
  currentFuelLiters: number;
  fuelPercentage: number;
  isDry: boolean;
  isReserve: boolean;
  batteryLevel: number;
  odometerKm: number;
  engineRunning: boolean;
  location: LocationData;
  vehicleCategory?: VehicleCategory;
}

/**
 * Mobile fuel delivery unit (service bike or bowser van).
 */
export interface DispatchUnit {
  id: string;
  driverName: string;
  driverPhone: string;
  vehicleType: 'Emergency Fuel Bike' | 'Mobile Bowser Van' | 'Service Truck';
  vehiclePlate: string;
  fuelCarriedLiters: number;
  fuelType: FuelType;
  currentLat: number;
  currentLng: number;
  etaMinutes: number;
  rating?: number;
}

/**
 * Petrol pump station registered in the emergency dispatch response network.
 */
export interface PetrolStation {
  id: string;
  name: string;
  brand: string;
  phone: string;
  address: string;
  latitude: number;
  longitude: number;
  availableCans: {
    '2L': number;
    '5L': number;
    '10L': number;
  };
  fuelPrices: {
    [key in FuelType]?: number;
  };
  isOpen: boolean;
  isOnline?: boolean;
  dispatchUnits: DispatchUnit[];
  responseTimeAvgMin: number;
  rating?: number;
  totalRescuesCompleted?: number;
}

/**
 * Bi-directional message record between stranded rider and petrol pump operator.
 */
export interface StationMessage {
  id: string;
  sender: 'rider' | 'station' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
}

/**
 * Payment calculation details for a rescue request.
 */
export interface PaymentDetails {
  fuelCost: number;
  deliveryFee: number;
  serviceFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  isPaid: boolean;
  currency: string;
}

/**
 * High-priority distress alert / rescue request ticket.
 */
export interface FuelAlert {
  id: string;
  bikeId: string;
  riderName: string;
  riderPhone: string;
  riderEmail?: string;
  bikeModel: string;
  licensePlate: string;
  vehicleCategory?: VehicleCategory;
  fuelType: FuelType;
  requestedFuelLiters: number;
  location: LocationData;
  timestamp: string;
  severity: AlertSeverity;
  status: DispatchStatus;
  targetStationId: string;
  targetStationName?: string;
  assignedUnit?: DispatchUnit;
  operatorNotes?: string;
  messages: StationMessage[];
  payment?: PaymentDetails;
  acknowledgedAt?: string;
  dispatchedAt?: string;
  arrivedAt?: string;
  resolvedAt?: string;
  emergencyContactNotified?: boolean;
}

/**
 * Request History Log Item for historical record keeping.
 */
export interface RequestHistoryItem {
  id: string;
  date: string;
  time: string;
  vehicle: string;
  licensePlate: string;
  vehicleCategory: VehicleCategory;
  fuelType: FuelType;
  liters: number;
  locationAddress: string;
  stationName: string;
  driverName?: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: 'completed' | 'cancelled';
  durationMinutes?: number;
  rating?: number;
}

/**
 * User Profile & Safety contacts.
 */
export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  savedVehicles: VehicleProfile[];
  savedAddresses: { label: string; address: string; lat: number; lng: number }[];
}

/**
 * System Notification Item.
 */
export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'emergency' | 'dispatch' | 'chat' | 'system' | 'success';
  timestamp: string;
  read: boolean;
}
