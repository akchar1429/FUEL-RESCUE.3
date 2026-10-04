import React from 'react';
import { 
  Fuel, 
  MapPin, 
  Crosshair, 
  Flame, 
  ShieldAlert, 
  Truck, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Phone, 
  Share2, 
  ArrowRight, 
  ChevronRight, 
  Star, 
  Navigation, 
  Battery, 
  Sparkles,
  LifeBuoy,
  History,
  Bike,
  Car
} from 'lucide-react';
import { 
  BikeTelemetry, 
  FuelAlert, 
  PetrolStation, 
  RequestHistoryItem, 
  VehicleProfile 
} from '../types';
import { formatCoordinates, formatDistance } from '../utils/geo';

interface HomeScreenProps {
  bike: BikeTelemetry;
  activeAlert: FuelAlert | null;
  stations: PetrolStation[];
  nearestStation: PetrolStation | null;
  distanceToNearestStation: number;
  history: RequestHistoryItem[];
  savedVehicles: VehicleProfile[];
  onOpenEmergencyWizard: () => void;
  onOpenQuickDryAlert: () => void;
  onTrackAlert: () => void;
  onOpenHistory: () => void;
  onOpenSafetyModal: () => void;
  onOpenShareModal: () => void;
  onLocateMe: () => void;
  isLocating: boolean;
  onSelectStation: (stationId: string) => void;
  onSwitchVehicle: (veh: VehicleProfile) => void;
  onSimulateRefuel: () => void;
  onUpdateFuel: (liters: number) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  bike,
  activeAlert,
  stations,
  nearestStation,
  distanceToNearestStation,
  history,
  savedVehicles,
  onOpenEmergencyWizard,
  onOpenQuickDryAlert,
  onTrackAlert,
  onOpenHistory,
  onOpenSafetyModal,
  onOpenShareModal,
  onLocateMe,
  isLocating,
  onSelectStation,
  onSwitchVehicle,
  onSimulateRefuel,
  onUpdateFuel,
}) => {
  const isEmergency = bike.isDry || (activeAlert && activeAlert.status !== 'completed' && activeAlert.status !== 'cancelled');

  return (
    <div className="space-y-6">
      {/* 1. Location Banner & Current GPS Accuracy */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Current Road Location
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 font-mono">
                  GPS ±{bike.location.accuracy || 10}m
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                {bike.location.address}
              </h3>
              {bike.location.landmark && (
                <p className="text-xs text-neutral-400">
                  Landmark: {bike.location.landmark}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={onLocateMe}
              disabled={isLocating}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-amber-400' : ''}`} />
              <span>{isLocating ? 'Locating...' : 'Refine GPS'}</span>
            </button>
            <button
              onClick={onOpenShareModal}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. HERO SECTION: 🚨 NEED FUEL NOW (Primary Emergency Action) */}
      <div className={`rounded-3xl p-6 sm:p-8 relative overflow-hidden transition-all border ${
        isEmergency
          ? 'bg-rose-950/70 border-rose-600/80 shadow-2xl shadow-rose-950/60'
          : 'bg-gradient-to-br from-neutral-900 via-neutral-900 to-rose-950/30 border-neutral-800 shadow-xl'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              <span>24/7 Roadside Fuel Rescue</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight">
              Stranded Out of Fuel?
              <span className="text-rose-500 block">We Deliver Rapid Roadside Fuel.</span>
            </h1>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Instant mobile dispatch straight to your exact coordinates. Certified 2L, 5L & 10L safety cans delivered by nearest petrol station runners in under 15 minutes.
            </p>
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <button
              onClick={onOpenEmergencyWizard}
              className="flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-base shadow-xl shadow-rose-900/50 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer group"
            >
              <ShieldAlert className="w-6 h-6 animate-pulse" />
              <span>🚨 NEED FUEL NOW</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={onOpenQuickDryAlert}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 text-xs font-bold border border-neutral-700 transition-colors cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>1-Tap Instant SOS (Yamaha MT-07)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Active Request Banner (if any active request exists) */}
      {activeAlert && activeAlert.status !== 'completed' && activeAlert.status !== 'cancelled' && (
        <div className="bg-gradient-to-r from-rose-950/60 to-neutral-900 border-2 border-rose-500/80 rounded-2xl p-4 sm:p-5 shadow-xl animate-pulse">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-rose-500 text-white flex items-center justify-center font-bold shadow-lg">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
                    Active Fuel Rescue In Progress
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-900 text-rose-200 font-mono font-bold">
                    #{activeAlert.id}
                  </span>
                </div>
                <h4 className="text-base font-black text-white mt-0.5">
                  Status: {activeAlert.status.replace(/_/g, ' ').toUpperCase()}
                </h4>
                <p className="text-xs text-neutral-300">
                  {activeAlert.bikeModel} • {activeAlert.requestedFuelLiters}L {activeAlert.fuelType} • {activeAlert.assignedUnit ? `Driver: ${activeAlert.assignedUnit.driverName}` : 'Assigning station runner...'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onTrackAlert}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <span>Open Live Radar & Tracking</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Telemetry Quick Bar & Saved Vehicles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* On-Bike IoT Telemetry Gauge */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Fuel className="w-4 h-4" />
              Vehicle Fuel Sensor
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
              bike.isDry
                ? 'bg-rose-950 text-rose-300 border border-rose-800 animate-pulse'
                : bike.isReserve
                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
            }`}>
              {bike.isDry ? '0% TANK DRY' : bike.isReserve ? 'RESERVE LOW' : 'NORMAL'}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-white font-mono">
                {bike.currentFuelLiters.toFixed(1)} <span className="text-sm font-normal text-neutral-400">/ {bike.tankCapacityLiters}L</span>
              </span>
              <span className="text-sm font-bold text-amber-400 font-mono">
                {bike.fuelPercentage.toFixed(1)}%
              </span>
            </div>

            {/* Fuel Bar */}
            <div className="w-full bg-neutral-950 h-3 rounded-full overflow-hidden p-0.5 border border-neutral-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  bike.isDry ? 'bg-rose-500 w-0' : bike.isReserve ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.max(bike.fuelPercentage, bike.isDry ? 0 : 4)}%` }}
              />
            </div>
          </div>

          {/* Quick Simulation Slider */}
          <div className="pt-2 border-t border-neutral-800/80 space-y-1">
            <div className="flex justify-between text-[11px] text-neutral-400">
              <span>Sensor Fuel Sim:</span>
              <span className="font-mono text-white">{bike.currentFuelLiters}L</span>
            </div>
            <input
              type="range"
              min={0}
              max={bike.tankCapacityLiters}
              step={0.1}
              value={bike.currentFuelLiters}
              onChange={(e) => onUpdateFuel(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Quick Vehicle Switcher */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Selected Vehicle
            </span>
            <span className="text-xs text-neutral-400 font-mono">
              {bike.licensePlate}
            </span>
          </div>

          <div className="space-y-2">
            {savedVehicles.slice(0, 3).map((veh) => {
              const isSelected = veh.model === bike.model && veh.licensePlate === bike.licensePlate;
              const Icon = veh.category === 'Car' ? Car : Bike;
              return (
                <button
                  key={veh.id}
                  onClick={() => onSwitchVehicle(veh)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/50 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-amber-400' : 'text-neutral-500'}`} />
                    <div>
                      <div className="text-xs font-bold text-white truncate max-w-[140px]">{veh.model}</div>
                      <div className="text-[10px] text-neutral-400">{veh.fuelType}</div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded-md">
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Safety & Support Hub */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              Safety & Quick Support
            </span>
          </div>

          <div className="space-y-2">
            <button
              onClick={onOpenSafetyModal}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-rose-400" />
                <span className="text-xs font-semibold text-white">Emergency Services (112/911)</span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-500" />
            </button>

            <button
              onClick={onOpenShareModal}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-semibold text-white">Broadcast WhatsApp GPS SOS</span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-500" />
            </button>

            <button
              onClick={onOpenHistory}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-semibold text-white">Past Rescue Receipts</span>
              </div>
              <span className="text-xs text-neutral-400 font-mono">{history.length} logs</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5. Nearby Emergency Fuel Stations & Service Providers */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Nearby Emergency Fuel Stations
              <span className="text-xs font-normal text-neutral-400">({stations.length} on-duty in response network)</span>
            </h3>
            <p className="text-xs text-neutral-400">
              Ranked by proximity to your current roadside coordinates
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {stations.map((st) => {
            const isNearest = nearestStation?.id === st.id;
            return (
              <div
                key={st.id}
                className={`p-4 rounded-xl border transition-all ${
                  isNearest
                    ? 'bg-neutral-950 border-amber-500/60 shadow-lg'
                    : 'bg-neutral-950 border-neutral-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                      {st.brand}
                    </span>
                    <h4 className="text-sm font-bold text-white mt-0.5 leading-snug">{st.name}</h4>
                  </div>
                  {isNearest && (
                    <span className="shrink-0 text-[10px] font-black text-neutral-950 bg-amber-400 px-2 py-0.5 rounded-full">
                      Closest
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1 text-xs text-neutral-400">
                  <div className="flex items-center justify-between">
                    <span>Response Time:</span>
                    <span className="text-emerald-400 font-bold">~{st.responseTimeAvgMin} mins</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Certified Cans:</span>
                    <span className="text-white font-mono">
                      2L({st.availableCans['2L']}) 5L({st.availableCans['5L']}) 10L({st.availableCans['10L']})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Petrol 95 Price:</span>
                    <span className="text-amber-400 font-mono font-bold">₹{st.fuelPrices['Petrol 95']?.toFixed(2)}/L</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-800/80 flex items-center justify-between">
                  <a
                    href={`tel:${st.phone}`}
                    className="flex items-center gap-1 text-xs text-neutral-300 hover:text-white"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{st.phone}</span>
                  </a>
                  <button
                    onClick={() => {
                      onSelectStation(st.id);
                      onOpenEmergencyWizard();
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                  >
                    Request Here
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
