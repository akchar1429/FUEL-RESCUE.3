import React, { useState, useEffect, useMemo } from 'react';
import { Fuel } from 'lucide-react';
import { Navbar, ActiveNavView } from './components/Navbar';
import { HomeScreen } from './components/HomeScreen';
import { LiveTrackingScreen } from './components/LiveTrackingScreen';
import { RiderDashboard } from './components/RiderDashboard';
import { PetrolPumpTerminal } from './components/PetrolPumpTerminal';
import { InteractiveMap } from './components/InteractiveMap';
import { AdminDashboard } from './components/AdminDashboard';
import { RequestHistoryScreen } from './components/RequestHistoryScreen';
import { EmergencyRequestWizard } from './components/EmergencyRequestWizard';
import { SafetyModal } from './components/SafetyModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SosShareModal } from './components/SosShareModal';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/ToastNotification';
import { ErrorBoundary } from './components/ErrorBoundary';

import { INITIAL_PETROL_STATIONS } from './data/mockStations';
import { 
  DEFAULT_USER_PROFILE, 
  DEFAULT_VEHICLES, 
  INITIAL_REQUEST_HISTORY 
} from './data/mockUserData';
import { 
  BikeTelemetry, 
  FuelAlert, 
  PetrolStation, 
  DispatchUnit, 
  FuelType, 
  LocationData, 
  VehicleCategory, 
  PaymentMethod,
  RequestHistoryItem,
  UserProfile,
  VehicleProfile,
  NotificationItem
} from './types';
import { calculateDistanceKm, LOCATION_PRESETS } from './utils/geo';
import { soundManager } from './utils/audio';
import {
  createEmergencyFuelRequest,
  transitionRequestStatus,
  isValidCoordinate,
} from './services/fuelRequestService';

const STORAGE_KEY_BIKE = 'fuelrescue_bike_state';
const STORAGE_KEY_ALERT = 'fuelrescue_active_alert';
const STORAGE_KEY_HISTORY = 'fuelrescue_history';
const STORAGE_KEY_PROFILE = 'fuelrescue_profile';
const STORAGE_KEY_STATIONS = 'fuelrescue_stations';

const DEFAULT_BIKE: BikeTelemetry = {
  bikeId: 'bike-yamaha-mt07',
  model: 'Yamaha MT-07 ABS',
  licensePlate: 'KA-04-MT-7742',
  ownerName: 'Alex Mercer',
  ownerPhone: '+1 (555) 234-5678',
  fuelType: 'Petrol 95',
  tankCapacityLiters: 14,
  currentFuelLiters: 2.2, // ~15% reserve
  fuelPercentage: 15.7,
  isDry: false,
  isReserve: true,
  batteryLevel: 94,
  odometerKm: 12450,
  engineRunning: true,
  location: { ...LOCATION_PRESETS[0].data },
  vehicleCategory: 'Bike',
};

export default function App() {
  // Navigation View: default to 'home'
  const [activeView, setActiveView] = useState<ActiveNavView>('home');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  // Modals
  const [isEmergencyWizardOpen, setIsEmergencyWizardOpen] = useState<boolean>(false);
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Stations State:
  // Hydrated from localStorage to persist custom inventory changes or online/offline status
  // across operator sessions; falls back safely to initial emergency network fixtures.
  const [stations, setStations] = useState<PetrolStation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STATIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Stations storage hydration error, falling back to defaults:', e);
    }
    return INITIAL_PETROL_STATIONS;
  });

  // User Profile:
  // Maintains motorist account data, garage vehicles, and ICE (In Case of Emergency) contacts.
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROFILE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && typeof parsed.name === 'string' && Array.isArray(parsed.savedVehicles)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Profile storage hydration error, falling back to defaults:', e);
    }
    return DEFAULT_USER_PROFILE;
  });

  // Request History:
  // Audit trail of completed and cancelled roadside missions with itemized receipts.
  const [history, setHistory] = useState<RequestHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('History storage hydration error, falling back to defaults:', e);
    }
    return INITIAL_REQUEST_HISTORY;
  });

  // Bike State (IoT Telemetry Stream):
  // Models the vehicle's electronic fuel tank sensor with calibrated reserve (<15%) and dry (<0.1L) tripwires.
  const [bike, setBike] = useState<BikeTelemetry>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BIKE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && parsed.location && isValidCoordinate(parsed.location.latitude, parsed.location.longitude)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Bike telemetry storage hydration error, falling back to defaults:', e);
    }
    return DEFAULT_BIKE;
  });

  // Active Emergency Alert State
  const [activeAlert, setActiveAlert] = useState<FuelAlert | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ALERT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string' && typeof parsed.status === 'string') {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Active alert storage hydration error, clearing corrupted alert:', e);
    }
    return null;
  });

  // Sync mute state with soundManager
  useEffect(() => {
    soundManager.setMuted(isMuted);
  }, [isMuted]);

  // Persist State
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BIKE, JSON.stringify(bike));
    } catch {}
  }, [bike]);

  useEffect(() => {
    try {
      if (activeAlert) {
        localStorage.setItem(STORAGE_KEY_ALERT, JSON.stringify(activeAlert));
      } else {
        localStorage.removeItem(STORAGE_KEY_ALERT);
      }
    } catch {}
  }, [activeAlert]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    } catch {}
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(userProfile));
    } catch {}
  }, [userProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STATIONS, JSON.stringify(stations));
    } catch {}
  }, [stations]);

  // Cross-tab Synchronization: Listen for alerts updated by other tabs/windows
  useEffect(() => {
    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_ALERT) {
        if (e.newValue) {
          try {
            const parsed: FuelAlert = JSON.parse(e.newValue);
            setActiveAlert(parsed);
            soundManager.playStationIncomingChime();
          } catch {}
        } else {
          setActiveAlert(null);
        }
      }
    };

    window.addEventListener('storage', handleStorageEvent);
    return () => window.removeEventListener('storage', handleStorageEvent);
  }, []);

  // Polling fetch callback for PetrolPumpTerminal
  const handlePollEmergencyRequests = (): FuelAlert | null => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ALERT);
      if (saved) {
        const parsed: FuelAlert = JSON.parse(saved);
        if (!activeAlert || activeAlert.id !== parsed.id || activeAlert.status !== parsed.status) {
          setActiveAlert(parsed);
        }
        return parsed;
      } else {
        if (activeAlert) {
          setActiveAlert(null);
        }
        return null;
      }
    } catch {
      return activeAlert;
    }
  };

  // Inbound Roadside Distress Simulator for testing automated polling reception
  const handleSimulateExternalRequest = (stationId?: string) => {
    const targetStation = stations.find((s) => s.id === stationId) || currentStation || stations[0];
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const externalId = `FR-${Date.now().toString().slice(-6)}`;

    const sampleVehicles = [
      { model: 'KTM Duke 390 ABS', plate: 'KA-05-KD-3921', category: 'Bike' as const, fuel: 'Petrol 95' as const, liters: 5 },
      { model: 'Royal Enfield Classic 350', plate: 'KA-02-RE-1984', category: 'Bike' as const, fuel: 'Petrol 91' as const, liters: 5 },
      { model: 'Hyundai Creta 1.5 SX', plate: 'KA-01-HC-8812', category: 'Car' as const, fuel: 'Petrol 95' as const, liters: 10 },
      { model: 'Toyota Innova Crysta', plate: 'KA-04-TI-4402', category: 'Van' as const, fuel: 'Diesel' as const, liters: 10 },
    ];
    const randomVeh = sampleVehicles[Math.floor(Math.random() * sampleVehicles.length)];

    const randomLat = targetStation.latitude + (Math.random() * 0.02 - 0.01);
    const randomLng = targetStation.longitude + (Math.random() * 0.02 - 0.01);

    const loc: LocationData = {
      latitude: Number(randomLat.toFixed(5)),
      longitude: Number(randomLng.toFixed(5)),
      accuracy: 12,
      address: `Highway Section near ${targetStation.name} (Bypass Km 8${Math.floor(Math.random() * 9)})`,
      landmark: 'Stranded on shoulder near milestone marker',
      roadName: 'State Highway Expressway',
      speed: 0,
      heading: 90,
    };

    const newAlert: FuelAlert = {
      id: externalId,
      bikeId: `ext-${Date.now()}`,
      riderName: 'Vikram Malhotra',
      riderPhone: '+1 (555) 789-0142',
      riderEmail: 'vikram.m@highwaynet.org',
      bikeModel: randomVeh.model,
      licensePlate: randomVeh.plate,
      vehicleCategory: randomVeh.category,
      fuelType: randomVeh.fuel,
      requestedFuelLiters: randomVeh.liters,
      location: loc,
      timestamp,
      severity: 'critical_dry',
      status: 'alert_sent',
      targetStationId: targetStation.id,
      targetStationName: targetStation.name,
      payment: {
        fuelCost: Number((randomVeh.liters * (targetStation.fuelPrices[randomVeh.fuel] || 106.80)).toFixed(2)),
        deliveryFee: 150.00,
        serviceFee: 50.00,
        totalAmount: Number((randomVeh.liters * (targetStation.fuelPrices[randomVeh.fuel] || 106.80) + 200.00).toFixed(2)),
        paymentMethod: 'card_on_delivery',
        isPaid: false,
        currency: 'INR',
      },
      messages: [
        {
          id: `msg-${Date.now()}-1`,
          sender: 'system',
          senderName: 'National Roadside Emergency Dispatch',
          text: `🚨 EXTERNAL INBOUND DISTRESS: Stranded vehicle ${randomVeh.model} (${randomVeh.plate}) ran dry. Automated signal routed to ${targetStation.name}.`,
          timestamp,
        },
      ],
    };

    setActiveAlert(newAlert);
    try {
      localStorage.setItem(STORAGE_KEY_ALERT, JSON.stringify(newAlert));
    } catch {}

    soundManager.playDryAlertAlarm();
    setTimeout(() => {
      soundManager.playStationIncomingChime();
    }, 500);

    addNotification(
      'New Emergency Request Detected via Polling',
      `Urgent: ${randomVeh.model} (${randomVeh.plate}) needs ${randomVeh.liters}L ${randomVeh.fuel} at ${targetStation.name}.`,
      'emergency'
    );
  };

  // Push Notification Helper
  const addNotification = (
    title: string,
    message: string,
    type: 'emergency' | 'dispatch' | 'chat' | 'system' | 'success' = 'system'
  ) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title,
      message,
      type,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);

    // Auto dismiss after 6s
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== newNotif.id));
    }, 6000);
  };

  const handleDismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Smart Provider Matching: Nearest online petrol station
  const nearestStation = useMemo(() => {
    const available = stations.filter((s) => s.isOnline !== false);
    const pool = available.length > 0 ? available : stations;
    if (!pool.length) return null;

    let closest = pool[0];
    let minDistance = Infinity;

    pool.forEach((st) => {
      const dist = calculateDistanceKm(
        bike.location.latitude,
        bike.location.longitude,
        st.latitude,
        st.longitude
      );
      if (dist < minDistance) {
        minDistance = dist;
        closest = st;
      }
    });

    return closest;
  }, [stations, bike.location.latitude, bike.location.longitude]);

  const distanceToNearestStation = useMemo(() => {
    if (!nearestStation) return 0;
    return calculateDistanceKm(
      bike.location.latitude,
      bike.location.longitude,
      nearestStation.latitude,
      nearestStation.longitude
    );
  }, [nearestStation, bike.location.latitude, bike.location.longitude]);

  const [selectedStationId, setSelectedStationId] = useState<string>(
    nearestStation?.id || INITIAL_PETROL_STATIONS[0].id
  );

  useEffect(() => {
    if (nearestStation && !activeAlert) {
      setSelectedStationId(nearestStation.id);
    }
  }, [nearestStation, activeAlert]);

  const currentStation = useMemo(() => {
    return stations.find((s) => s.id === selectedStationId) || stations[0];
  }, [stations, selectedStationId]);

  const distanceToCurrentStation = useMemo(() => {
    return calculateDistanceKm(
      bike.location.latitude,
      bike.location.longitude,
      currentStation.latitude,
      currentStation.longitude
    );
  }, [bike.location, currentStation]);

  // EMERGENCY REQUEST CREATION VIA 5-STEP WIZARD
  const handleConfirmRequestFromWizard = (data: {
    vehicleCategory: VehicleCategory;
    vehicleModel: string;
    licensePlate: string;
    fuelType: FuelType;
    quantityLiters: number;
    location: LocationData;
    paymentMethod: PaymentMethod;
    fuelCost: number;
    deliveryFee: number;
    serviceFee: number;
    totalAmount: number;
  }) => {
    const targetStation = nearestStation || stations[0];
    let newAlert: FuelAlert;
    try {
      newAlert = createEmergencyFuelRequest(
        {
          vehicleCategory: data.vehicleCategory,
          vehicleModel: data.vehicleModel,
          licensePlate: data.licensePlate,
          fuelType: data.fuelType,
          quantityLiters: data.quantityLiters,
          location: data.location,
          paymentMethod: data.paymentMethod,
          targetStationId: targetStation.id,
          targetStationName: targetStation.name,
        },
        userProfile,
        targetStation,
        distanceToNearestStation
      );
      newAlert.bikeId = bike.bikeId;
    } catch (err) {
      addNotification(
        'Request Validation Error',
        err instanceof Error ? err.message : 'Unable to create emergency fuel request.',
        'emergency'
      );
      return;
    }

    // Set bike status
    setBike((prev) => ({
      ...prev,
      model: data.vehicleModel,
      licensePlate: data.licensePlate,
      fuelType: data.fuelType,
      currentFuelLiters: 0,
      fuelPercentage: 0,
      isDry: true,
      isReserve: false,
      engineRunning: false,
      location: data.location,
      vehicleCategory: data.vehicleCategory,
    }));

    setActiveAlert(newAlert);
    setSelectedStationId(targetStation.id);

    // Audio & Toasts
    soundManager.playDryAlertAlarm();
    addNotification(
      'Emergency Request Broadcasted',
      `Targeting ${targetStation.name}. Live coordinates transmitted.`,
      'emergency'
    );

    setTimeout(() => {
      soundManager.playStationIncomingChime();
    }, 600);

    // Switch to live tracking view
    setActiveView('track');
  };

  // AUTOMATIC DRY FUEL TRIGGER (Simulated IoT)
  const triggerDryFuelEmergency = (customLocation?: typeof bike.location) => {
    const loc = customLocation || bike.location;
    const targetStation = nearestStation || stations[0];
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    setBike((prev) => ({
      ...prev,
      currentFuelLiters: 0,
      fuelPercentage: 0,
      isDry: true,
      isReserve: false,
      engineRunning: false,
      location: loc,
    }));

    const newAlert: FuelAlert = {
      id: `FR-${Date.now().toString().slice(-6)}`,
      bikeId: bike.bikeId,
      riderName: userProfile.name,
      riderPhone: userProfile.phone,
      bikeModel: bike.model,
      licensePlate: bike.licensePlate,
      fuelType: bike.fuelType,
      requestedFuelLiters: 5,
      location: loc,
      timestamp,
      severity: 'critical_dry',
      status: 'alert_sent',
      targetStationId: targetStation.id,
      targetStationName: targetStation.name,
      payment: {
        fuelCost: Number((5 * (targetStation.fuelPrices[bike.fuelType] || 106.80)).toFixed(2)),
        deliveryFee: 150.00,
        serviceFee: 50.00,
        totalAmount: Number((5 * (targetStation.fuelPrices[bike.fuelType] || 106.80) + 200.00).toFixed(2)),
        paymentMethod: 'card_on_delivery',
        isPaid: false,
        currency: 'INR',
      },
      messages: [
        {
          id: `msg-${Date.now()}-1`,
          sender: 'system',
          senderName: 'On-Board IoT Fuel Sensor',
          text: `🚨 CRITICAL SENSOR ALERT: Tank reached 0.00L. Automatic distress alert transmitted to ${targetStation.name}.`,
          timestamp,
        },
      ],
    };

    setActiveAlert(newAlert);
    setSelectedStationId(targetStation.id);

    soundManager.playDryAlertAlarm();
    addNotification('IoT Dry Fuel Alarm', `Tank is empty (0.0L). Rescue alert sent to ${targetStation.name}.`, 'emergency');

    setTimeout(() => {
      soundManager.playStationIncomingChime();
    }, 600);

    setActiveView('track');
  };

  // Sensor slider update
  const handleUpdateFuel = (liters: number) => {
    const rounded = Math.max(0, Math.min(bike.tankCapacityLiters, Number(liters.toFixed(1))));
    const pct = Number(((rounded / bike.tankCapacityLiters) * 100).toFixed(1));
    const isDry = rounded <= 0.05;
    const isReserve = rounded > 0.05 && pct <= 15;

    setBike((prev) => ({
      ...prev,
      currentFuelLiters: rounded,
      fuelPercentage: pct,
      isDry,
      isReserve,
      engineRunning: !isDry,
    }));

    if (isDry && (!activeAlert || activeAlert.status === 'completed')) {
      triggerDryFuelEmergency();
    } else if (!isDry && activeAlert && activeAlert.status === 'alert_sent') {
      setActiveAlert(null);
    }
  };

  // STATION SOFTWARE ACTIONS
  /**
   * Station Incident Acknowledgement:
   * Transitions ticket from 'alert_sent' to 'acknowledged_by_station'.
   * Signals the stranded motorist that an operator has assumed command of the ticket,
   * stamps acknowledgedAt, and appends a verified dispatch desk message.
   */
  const handleAcknowledgeAlert = () => {
    if (!activeAlert) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    try {
      const transitioned = transitionRequestStatus(activeAlert, 'acknowledged_by_station');
      setActiveAlert({
        ...transitioned,
        messages: [
          ...transitioned.messages,
          {
            id: `msg-${Date.now()}`,
            sender: 'station',
            senderName: `${currentStation.name} Operator`,
            text: `Alert received & acknowledged. Preparing emergency dispatch runner.`,
            timestamp: time,
          },
        ],
      });
    } catch (err) {
      addNotification('Transition Blocked', err instanceof Error ? err.message : 'Unable to acknowledge incident.', 'system');
      return;
    }

    soundManager.playDispatchAssignedTone();
    addNotification('Provider Acknowledged', `${currentStation.name} accepted your fuel emergency.`, 'dispatch');
  };

  /**
   * Field Runner Dispatch Assignment:
   * Transitions status to 'dispatch_assigned', links the specific mobile unit (driver, plate, vehicle type),
   * decrements the station's certified jerry-can stock, and broadcasts runner telemetry to customer.
   */
  const handleAssignDispatch = (unit: DispatchUnit, fuelCan: '2L' | '5L' | '10L', customNote: string) => {
    if (!activeAlert) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    try {
      const transitioned = transitionRequestStatus(activeAlert, 'dispatch_assigned', {
        assignedUnit: unit,
        operatorNote: customNote || undefined,
      });
      setActiveAlert({
        ...transitioned,
        messages: [
          ...transitioned.messages,
          {
            id: `msg-${Date.now()}`,
            sender: 'station',
            senderName: `${currentStation.brand} Dispatch Desk`,
            text: `🚨 EMERGENCY RUNNER DISPATCHED: Driver ${unit.driverName} (${unit.vehicleType} #${unit.vehiclePlate}) is en route carrying ${fuelCan} ${transitioned.fuelType}. ETA ~${unit.etaMinutes} mins.${customNote ? ` Note: ${customNote}` : ''}`,
            timestamp: time,
          },
        ],
      });
    } catch (err) {
      addNotification('Dispatch Transition Error', err instanceof Error ? err.message : 'Cannot assign dispatch right now.', 'system');
      return;
    }

    // Decrement allocated emergency jerry can stock for the dispatching station
    setStations((prev) =>
      prev.map((s) =>
        s.id === currentStation.id
          ? {
              ...s,
              availableCans: {
                ...s.availableCans,
                [fuelCan]: Math.max(0, s.availableCans[fuelCan] - 1),
              },
            }
          : s
      )
    );

    soundManager.playDispatchAssignedTone();
    addNotification('Runner Dispatched', `Driver ${unit.driverName} en route with ${fuelCan} fuel. ETA ~${unit.etaMinutes}m.`, 'dispatch');
  };

  const handleUpdateDispatchStatus = (status: 'en_route' | 'arrived' | 'completed') => {
    if (!activeAlert) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let transitioned: FuelAlert;
    try {
      transitioned = transitionRequestStatus(activeAlert, status);
    } catch (err) {
      addNotification('Invalid Status Update', err instanceof Error ? err.message : 'Cannot update mission status.', 'system');
      return;
    }

    let statusText = '';
    if (status === 'en_route') {
      statusText = `Driver ${activeAlert.assignedUnit?.driverName || 'Responder'} is on the road approaching your location.`;
      addNotification('Driver En Route', 'Vehicle is approaching your coordinates.', 'dispatch');
    } else if (status === 'arrived') {
      statusText = `Driver has arrived on scene at your stranded vehicle. Commencing safety refueling.`;
      addNotification('Driver Arrived', 'Driver is on scene at your vehicle.', 'success');
    } else if (status === 'completed') {
      statusText = `✅ Refueling completed! ${activeAlert.requestedFuelLiters}L of ${activeAlert.fuelType} added. Vehicle ready to drive.`;
      addNotification('Rescue Completed', 'Fuel delivered and verified. Have a safe journey!', 'success');
    }

    setActiveAlert({
      ...transitioned,
      messages: [
        ...transitioned.messages,
        {
          id: `msg-${Date.now()}`,
          sender: 'station',
          senderName: `${currentStation.brand} Mobile Assist`,
          text: statusText,
          timestamp: time,
        },
      ],
    });

    if (status === 'completed') {
      soundManager.playSuccessChime();

      // Increment station completed rescues counter
      setStations((prev) =>
        prev.map((s) =>
          s.id === (activeAlert.targetStationId || currentStation.id)
            ? { ...s, totalRescuesCompleted: (s.totalRescuesCompleted || 0) + 1 }
            : s
        )
      );

      // Log into Request History
      const historyRecord: RequestHistoryItem = {
        id: activeAlert.id,
        date: 'Today',
        time,
        vehicle: activeAlert.bikeModel,
        licensePlate: activeAlert.licensePlate,
        vehicleCategory: activeAlert.vehicleCategory || 'Bike',
        fuelType: activeAlert.fuelType,
        liters: activeAlert.requestedFuelLiters,
        locationAddress: activeAlert.location.address,
        stationName: activeAlert.targetStationName || currentStation.name,
        driverName: activeAlert.assignedUnit?.driverName || 'Station Runner',
        totalAmount: activeAlert.payment?.totalAmount || 734.00,
        paymentMethod: activeAlert.payment?.paymentMethod || 'card_on_delivery',
        status: 'completed',
        durationMinutes: 12,
        rating: 5,
      };

      setHistory((prev) => [historyRecord, ...prev]);

      // Refuel bike back to 5 Liters
      setBike((prev) => ({
        ...prev,
        currentFuelLiters: 5,
        fuelPercentage: Number(((5 / prev.tankCapacityLiters) * 100).toFixed(1)),
        isDry: false,
        isReserve: false,
        engineRunning: true,
      }));
    } else {
      soundManager.playDispatchAssignedTone();
    }
  };

  const handleSendMessageFromRider = (text: string) => {
    if (!activeAlert) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setActiveAlert((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: `msg-${Date.now()}`,
            sender: 'rider',
            senderName: userProfile.name,
            text,
            timestamp: time,
          },
        ],
      };
    });
  };

  const handleSendStationMessage = (text: string) => {
    if (!activeAlert) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setActiveAlert((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: `msg-${Date.now()}`,
            sender: 'station',
            senderName: `${currentStation.name} Operator`,
            text,
            timestamp: time,
          },
        ],
      };
    });
    soundManager.playDispatchAssignedTone();
    addNotification('New Message from Station', text, 'chat');
  };

  const handleCancelAlert = () => {
    if (activeAlert) {
      const historyRecord: RequestHistoryItem = {
        id: activeAlert.id,
        date: 'Today',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        vehicle: activeAlert.bikeModel,
        licensePlate: activeAlert.licensePlate,
        vehicleCategory: activeAlert.vehicleCategory || 'Bike',
        fuelType: activeAlert.fuelType,
        liters: activeAlert.requestedFuelLiters,
        locationAddress: activeAlert.location.address,
        stationName: activeAlert.targetStationName || currentStation.name,
        driverName: activeAlert.assignedUnit?.driverName,
        totalAmount: 0,
        paymentMethod: activeAlert.payment?.paymentMethod || 'card_on_delivery',
        status: 'cancelled',
        durationMinutes: 4,
      };
      setHistory((prev) => [historyRecord, ...prev]);
    }

    setActiveAlert(null);
    setBike((prev) => ({
      ...prev,
      isDry: false,
    }));
    addNotification('Rescue Cancelled', 'Your fuel request has been withdrawn.', 'system');
  };

  const handleSimulateRefuel = () => {
    soundManager.playSuccessChime();
    setBike((prev) => ({
      ...prev,
      currentFuelLiters: 6,
      fuelPercentage: Number(((6 / prev.tankCapacityLiters) * 100).toFixed(1)),
      isDry: false,
      isReserve: false,
      engineRunning: true,
    }));
    setActiveAlert(null);
    addNotification('Vehicle Refueled', 'Tank refilled to 6 Liters. Ready to ride!', 'success');
  };

  const handleRelocateBike = (lat: number, lng: number) => {
    const updatedLocation = {
      ...bike.location,
      latitude: Number(lat.toFixed(5)),
      longitude: Number(lng.toFixed(5)),
      address: `Roadway Pin (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      landmark: 'Custom Map Pin',
    };

    setBike((prev) => ({
      ...prev,
      location: updatedLocation,
    }));

    if (activeAlert) {
      setActiveAlert((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          location: updatedLocation,
        };
      });
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      addNotification(
        'Geolocation Unavailable',
        'Your browser does not support automatic GPS detection. Please enter your road address manually or select a preset.',
        'system'
      );
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude, accuracy } = pos.coords;
        const newLoc = {
          latitude,
          longitude,
          accuracy: Math.round(accuracy),
          address: `Current Roadside GPS Location`,
          landmark: `Accuracy: ±${Math.round(accuracy)}m`,
        };
        setBike((prev) => ({
          ...prev,
          location: newLoc,
        }));
        if (activeAlert) {
          setActiveAlert((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              location: newLoc,
            };
          });
        }
        addNotification('GPS Location Updated', `Accuracy: ±${Math.round(accuracy)}m`, 'system');
      },
      (err) => {
        setIsLocating(false);
        console.warn('Geolocation error:', err.message);
        addNotification('Location Warning', 'Unable to determine GPS. You may select location manually.', 'system');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleToggleStationOnline = (stationId: string) => {
    setStations((prev) =>
      prev.map((s) => (s.id === stationId ? { ...s, isOnline: s.isOnline === false ? true : false } : s))
    );
  };

  const handleSwitchVehicle = (veh: VehicleProfile) => {
    setBike((prev) => ({
      ...prev,
      model: veh.model,
      licensePlate: veh.licensePlate,
      fuelType: veh.fuelType,
      tankCapacityLiters: veh.tankCapacityLiters,
      vehicleCategory: veh.category,
      currentFuelLiters: Math.min(prev.currentFuelLiters, veh.tankCapacityLiters),
    }));
    addNotification('Vehicle Switched', `Active vehicle: ${veh.model} (${veh.licensePlate})`, 'system');
  };

  const handleSaveProfile = (updated: UserProfile) => {
    setUserProfile(updated);
    addNotification('Profile Saved', 'Personal information and vehicles updated.', 'success');
  };

  return (
    <div className="min-h-screen bg-forest-950 text-emerald-50 flex flex-col font-sans">
      {/* Toast Notifications */}
      <ToastContainer notifications={notifications} onDismiss={handleDismissNotification} />

      {/* Modern FUEL-RESCUE Navigation */}
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        isMuted={isMuted}
        setIsMuted={setIsMuted}
        activeAlert={activeAlert}
        bike={bike}
        onOpenEmergencyWizard={() => setIsEmergencyWizardOpen(true)}
        onTriggerDryAlert={() => triggerDryFuelEmergency()}
        onResetSystem={handleSimulateRefuel}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenSafety={() => setIsSafetyModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* VIEW 1: HOME DASHBOARD */}
        {activeView === 'home' && (
          <ErrorBoundary fallbackTitle="Home Dashboard Encountered an Error">
            <HomeScreen
              bike={bike}
              activeAlert={activeAlert}
              stations={stations}
              nearestStation={nearestStation}
              distanceToNearestStation={distanceToNearestStation}
              history={history}
              savedVehicles={userProfile.savedVehicles}
              onOpenEmergencyWizard={() => setIsEmergencyWizardOpen(true)}
              onOpenQuickDryAlert={() => triggerDryFuelEmergency()}
              onTrackAlert={() => setActiveView('track')}
              onOpenHistory={() => setActiveView('history')}
              onOpenSafetyModal={() => setIsSafetyModalOpen(true)}
              onOpenShareModal={() => setIsShareModalOpen(true)}
              onLocateMe={handleLocateMe}
              isLocating={isLocating}
              onSelectStation={setSelectedStationId}
              onSwitchVehicle={handleSwitchVehicle}
              onSimulateRefuel={handleSimulateRefuel}
              onUpdateFuel={handleUpdateFuel}
            />
          </ErrorBoundary>
        )}

        {/* VIEW 2: LIVE REQUEST TRACKING */}
        {activeView === 'track' && (
          <ErrorBoundary fallbackTitle="Live Tracking Screen Encountered an Error" onNavigateHome={() => setActiveView('home')}>
            {activeAlert ? (
              <div className="space-y-6">
                <LiveTrackingScreen
                  activeAlert={activeAlert}
                  station={currentStation}
                  distanceToStation={distanceToCurrentStation}
                  onSendMessage={handleSendMessageFromRider}
                  onCancelAlert={handleCancelAlert}
                  onSimulateRefuel={handleSimulateRefuel}
                  onOpenShareModal={() => setIsShareModalOpen(true)}
                />

                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-sage-400 px-1">
                    Live GPS Radar & Runner Route
                  </span>
                  <InteractiveMap
                    bike={bike}
                    stations={stations}
                    activeAlert={activeAlert}
                    onRelocateBike={handleRelocateBike}
                    onLocateMe={handleLocateMe}
                    isLocating={isLocating}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-forest-900 border border-forest-800 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-forest-800 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
                  <Fuel className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">No Active Fuel Rescue Request</h3>
                  <p className="text-xs text-sage-400 mt-1 max-w-sm mx-auto">
                    When you run out of fuel or submit an emergency request, your live driver radar and delivery status will appear here.
                  </p>
                </div>
                <button
                  onClick={() => setIsEmergencyWizardOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-forest-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-transform active:scale-95 cursor-pointer"
                >
                  ⚡ REQUEST FUEL RESCUE NOW
                </button>
              </div>
            )}
          </ErrorBoundary>
        )}

        {/* VIEW 3: PETROL PUMP TERMINAL ("THEIR OWN SOFTWARE") */}
        {activeView === 'station' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <ErrorBoundary fallbackTitle="Petrol Pump Terminal Encountered an Error" onNavigateHome={() => setActiveView('home')}>
              <PetrolPumpTerminal
                station={currentStation}
                stations={stations}
                onSelectStation={setSelectedStationId}
                activeAlert={activeAlert}
                distanceToRider={distanceToCurrentStation}
                onAcknowledgeAlert={handleAcknowledgeAlert}
                onAssignDispatch={handleAssignDispatch}
                onUpdateDispatchStatus={handleUpdateDispatchStatus}
                onSendStationMessage={handleSendStationMessage}
                onPollEmergencyAlerts={handlePollEmergencyRequests}
                onSimulateExternalRequest={handleSimulateExternalRequest}
              />
            </ErrorBoundary>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sage-400 px-1">
                Station Dispatch Radar
              </span>
              <ErrorBoundary fallbackTitle="Live Map Radar Encountered an Error">
                <InteractiveMap
                  bike={bike}
                  stations={stations}
                  activeAlert={activeAlert}
                  onRelocateBike={handleRelocateBike}
                  onLocateMe={handleLocateMe}
                  isLocating={isLocating}
                />
              </ErrorBoundary>
            </div>
          </div>
        )}

        {/* VIEW 4: ADMIN FLEET DASHBOARD */}
        {activeView === 'admin' && (
          <ErrorBoundary fallbackTitle="Admin Fleet Dashboard Encountered an Error" onNavigateHome={() => setActiveView('home')}>
            <AdminDashboard
              stations={stations}
              onToggleStationOnline={handleToggleStationOnline}
              activeAlert={activeAlert}
              history={history}
            />
          </ErrorBoundary>
        )}

        {/* VIEW 5: REQUEST HISTORY */}
        {activeView === 'history' && (
          <ErrorBoundary fallbackTitle="Request History Encountered an Error" onNavigateHome={() => setActiveView('home')}>
            <RequestHistoryScreen history={history} />
          </ErrorBoundary>
        )}

        {/* VIEW 6: FULL GPS MAP RADAR */}
        {activeView === 'map' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Live Roadside Fuel Radar & Dispatch Map
                </h2>
                <p className="text-xs text-sage-400">
                  Interactive OpenStreetMap with live telemetry pins, emergency stations, and mobile dispatch routing.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEmergencyWizardOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-forest-950 shadow-md shadow-emerald-950/40 transition-colors cursor-pointer"
                >
                  Request Fuel Here
                </button>
              </div>
            </div>

            <ErrorBoundary fallbackTitle="Live Map Radar Encountered an Error">
              <InteractiveMap
                bike={bike}
                stations={stations}
                activeAlert={activeAlert}
                onRelocateBike={handleRelocateBike}
                onLocateMe={handleLocateMe}
                isLocating={isLocating}
              />
            </ErrorBoundary>
          </div>
        )}

        {/* VIEW 7: DUAL VIEW SIMULATOR (Preserved from original implementation!) */}
        {activeView === 'split' && (
          <div className="space-y-6">
            <div className="bg-forest-900/70 border border-forest-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <span className="font-semibold text-emerald-50">
                  Dual Software Simulator
                </span>
                <span className="text-sage-400">
                  Watch live as the bike triggers dry fuel, transmits distress to the pump terminal, and receives the response on the rider dashboard.
                </span>
              </div>
              <button
                onClick={() => triggerDryFuelEmergency()}
                disabled={bike.isDry}
                className="px-3.5 py-1.5 rounded-lg font-bold bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-forest-950 shadow-md shadow-amber-500/20 disabled:opacity-40 transition-colors self-start sm:self-auto cursor-pointer"
              >
                Simulate Dry Tank (0.0L)
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: Rider Personal Dashboard */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Perspective 1: Rider Personal Dashboard
                  </span>
                  <span className="text-[11px] text-sage-400 font-mono">
                    {bike.ownerName} ({bike.model})
                  </span>
                </div>
                <ErrorBoundary fallbackTitle="Rider Dashboard Encountered an Error" onNavigateHome={() => setActiveView('home')}>
                  <RiderDashboard
                    bike={bike}
                    activeAlert={activeAlert}
                    nearestStation={nearestStation}
                    distanceToStation={distanceToNearestStation}
                    onUpdateFuel={handleUpdateFuel}
                    onManualTriggerDry={() => triggerDryFuelEmergency()}
                    onSendMessage={handleSendMessageFromRider}
                    onCancelAlert={handleCancelAlert}
                    onSimulateRefuel={handleSimulateRefuel}
                    onOpenShareModal={() => setIsShareModalOpen(true)}
                    onLocateMe={handleLocateMe}
                    isLocating={isLocating}
                  />
                </ErrorBoundary>
              </div>

              {/* Right Column: Petrol Pump Station Software */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Perspective 2: Petrol Pump Terminal ("Their Own Software")
                  </span>
                  <span className="text-[11px] text-sage-400 font-mono">
                    {currentStation.name}
                  </span>
                </div>
                <ErrorBoundary fallbackTitle="Petrol Pump Terminal Encountered an Error" onNavigateHome={() => setActiveView('home')}>
                  <PetrolPumpTerminal
                    station={currentStation}
                    stations={stations}
                    onSelectStation={setSelectedStationId}
                    activeAlert={activeAlert}
                    distanceToRider={distanceToCurrentStation}
                    onAcknowledgeAlert={handleAcknowledgeAlert}
                    onAssignDispatch={handleAssignDispatch}
                    onUpdateDispatchStatus={handleUpdateDispatchStatus}
                    onSendStationMessage={handleSendStationMessage}
                    onPollEmergencyAlerts={handlePollEmergencyRequests}
                    onSimulateExternalRequest={handleSimulateExternalRequest}
                  />
                </ErrorBoundary>
              </div>
            </div>

            {/* Embedded Live Map on Dual View */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-sage-400">
                  Live GPS Map & Route Navigation
                </span>
                <span className="text-[11px] text-sage-500">
                  Showing stranded bike position & nearby emergency fuel stations
                </span>
              </div>
              <ErrorBoundary fallbackTitle="Live Map Radar Encountered an Error">
                <InteractiveMap
                  bike={bike}
                  stations={stations}
                  activeAlert={activeAlert}
                  onRelocateBike={handleRelocateBike}
                  onLocateMe={handleLocateMe}
                  isLocating={isLocating}
                />
              </ErrorBoundary>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-forest-800 bg-forest-950 py-4 text-center text-xs text-sage-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>FUEL-RESCUE • 24/7 Rapid Roadside Emergency Fuel Dispatch Network</span>
          <span className="font-mono text-sage-400">
            GPS: {bike.location.latitude.toFixed(4)}°, {bike.location.longitude.toFixed(4)}° ({bike.location.address})
          </span>
        </div>
      </footer>

      {/* Modals wrapped in ErrorBoundary for isolated recovery */}
      <ErrorBoundary fallbackTitle="Modal Dialog Encountered an Error" onNavigateHome={() => setActiveView('home')}>
        <EmergencyRequestWizard
          isOpen={isEmergencyWizardOpen}
          onClose={() => setIsEmergencyWizardOpen(false)}
          currentLocation={bike.location}
          nearestStation={nearestStation}
          distanceToStation={distanceToNearestStation}
          savedVehicles={userProfile.savedVehicles}
          onConfirmRequest={handleConfirmRequestFromWizard}
          onLocateMe={handleLocateMe}
          isLocating={isLocating}
        />

        <SafetyModal
          isOpen={isSafetyModalOpen}
          onClose={() => setIsSafetyModalOpen(false)}
          userProfile={userProfile}
          currentLocation={bike.location}
        />

        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          userProfile={userProfile}
          onSaveProfile={handleSaveProfile}
        />

        <SosShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          bike={bike}
          activeAlert={activeAlert}
        />

        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          bike={bike}
          onSaveBike={(updated) => setBike((prev) => ({ ...prev, ...updated }))}
        />
      </ErrorBoundary>
    </div>
  );
}
