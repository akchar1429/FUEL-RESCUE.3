import React from 'react';
import { 
  Fuel, 
  MapPin, 
  Volume2, 
  VolumeX, 
  Flame, 
  Columns, 
  User, 
  Building2, 
  Map as MapIcon, 
  RotateCcw, 
  Sparkles, 
  ShieldAlert, 
  History, 
  Navigation, 
  Shield, 
  Activity,
  LifeBuoy
} from 'lucide-react';
import { FuelAlert, BikeTelemetry } from '../types';

export type ActiveNavView = 'home' | 'track' | 'station' | 'admin' | 'history' | 'map' | 'split';

interface NavbarProps {
  activeView: ActiveNavView;
  setActiveView: (view: ActiveNavView) => void;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  activeAlert: FuelAlert | null;
  bike: BikeTelemetry;
  onOpenEmergencyWizard: () => void;
  onTriggerDryAlert: () => void;
  onResetSystem: () => void;
  onOpenProfile: () => void;
  onOpenSafety: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  setActiveView,
  isMuted,
  setIsMuted,
  activeAlert,
  bike,
  onOpenEmergencyWizard,
  onTriggerDryAlert,
  onResetSystem,
  onOpenProfile,
  onOpenSafety,
}) => {
  const isEmergency = bike.isDry || (activeAlert && activeAlert.status !== 'completed' && activeAlert.status !== 'cancelled');

  return (
    <>
      <header className="border-b border-forest-800 bg-forest-950/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Logo & Core Title */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveView('home')}
                className="flex items-center gap-2.5 text-left group cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                  isEmergency 
                    ? 'bg-amber-400 text-forest-950 shadow-lg shadow-amber-500/40 animate-pulse' 
                    : 'bg-emerald-600 text-white font-bold shadow-md shadow-emerald-950/50'
                }`}>
                  <Fuel className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-1">
                      FUEL<span className="text-emerald-400">-RESCUE</span>
                    </h1>
                    <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                      Emergency Roadside Platform
                    </span>
                  </div>
                  <p className="text-[11px] text-sage-400 hidden md:block">
                    24/7 Stranded Vehicle Fuel Dispatch & Station Network
                  </p>
                </div>
              </button>
            </div>

            {/* Desktop Navigation Links / View Switcher */}
            <nav className="hidden lg:flex items-center bg-forest-900/90 p-1 rounded-xl border border-forest-800 text-xs font-semibold">
              <button
                onClick={() => setActiveView('home')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  activeView === 'home'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
              >
                Home
              </button>

              <button
                onClick={() => setActiveView('track')}
                className={`relative px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'track'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Live Tracking</span>
                {isEmergency && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                )}
              </button>

              <button
                onClick={() => setActiveView('station')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'station'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Pump Terminal</span>
                {activeAlert && activeAlert.status === 'alert_sent' && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                )}
              </button>

              <button
                onClick={() => setActiveView('admin')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'admin'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Fleet Admin</span>
              </button>

              <button
                onClick={() => setActiveView('history')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'history'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>History</span>
              </button>

              <button
                onClick={() => setActiveView('map')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'map'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map Radar</span>
              </button>

              <button
                onClick={() => setActiveView('split')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'split'
                    ? 'bg-amber-400 text-forest-950 font-bold shadow-sm'
                    : 'text-sage-400 hover:text-white hover:bg-forest-800'
                }`}
                title="View Rider and Station software side-by-side"
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Dual View</span>
              </button>
            </nav>

            {/* Right Action Icons & Emergency Callout */}
            <div className="flex items-center gap-2">
              {/* Primary Emergency Action */}
              <button
                onClick={onOpenEmergencyWizard}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-amber-400 hover:bg-amber-300 text-forest-950 shadow-md shadow-amber-500/20 transition-transform active:scale-95 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 animate-pulse" />
                <span className="hidden sm:inline">REQUEST FUEL</span>
                <span className="sm:hidden">SOS</span>
              </button>

              {/* Siren Audio Toggle */}
              <button
                onClick={() => setIsMuted(!isMuted)}
                title={isMuted ? 'Unmute Emergency Siren' : 'Mute Emergency Siren'}
                className="p-2 rounded-xl bg-forest-900 border border-forest-800 text-sage-400 hover:text-white hover:bg-forest-800 transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-sage-500" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
              </button>

              {/* Roadside Safety Hub */}
              <button
                onClick={onOpenSafety}
                title="Roadside Safety & Helplines"
                className="p-2 rounded-xl bg-forest-900 border border-forest-800 text-sage-400 hover:text-emerald-300 hover:bg-forest-800 transition-colors cursor-pointer"
              >
                <LifeBuoy className="w-4 h-4 text-emerald-400" />
              </button>

              {/* Profile / Garage Settings */}
              <button
                onClick={onOpenProfile}
                title="User Profile & Garage Fleet"
                className="p-2 rounded-xl bg-forest-900 border border-forest-800 text-sage-400 hover:text-white hover:bg-forest-800 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-amber-400" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (Essential for Roadside One-Thumb Ergonomics) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-forest-950/95 backdrop-blur border-t border-forest-800 px-2 py-1.5">
        <div className="flex items-center justify-around text-[10px] font-semibold text-sage-400">
          <button
            onClick={() => setActiveView('home')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors cursor-pointer ${
              activeView === 'home' ? 'text-emerald-400 font-bold' : 'hover:text-white'
            }`}
          >
            <Fuel className="w-4 h-4" />
            <span>Home</span>
          </button>

          <button
            onClick={() => setActiveView('track')}
            className={`relative flex flex-col items-center py-1 px-2 rounded-lg transition-colors cursor-pointer ${
              activeView === 'track' ? 'text-emerald-400 font-bold' : 'hover:text-white'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>Track</span>
            {isEmergency && (
              <span className="absolute top-0.5 right-2 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            )}
          </button>

          <button
            onClick={onOpenEmergencyWizard}
            className="flex flex-col items-center py-1 px-3 -mt-4 bg-amber-400 text-forest-950 rounded-xl shadow-lg shadow-amber-500/30 cursor-pointer"
          >
            <ShieldAlert className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase">RESCUE</span>
          </button>

          <button
            onClick={() => setActiveView('station')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors cursor-pointer ${
              activeView === 'station' ? 'text-teal-400 font-bold' : 'hover:text-white'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Station</span>
          </button>

          <button
            onClick={() => setActiveView('admin')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors cursor-pointer ${
              activeView === 'admin' ? 'text-amber-400 font-bold' : 'hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Fleet</span>
          </button>

          <button
            onClick={() => setActiveView('history')}
            className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors cursor-pointer ${
              activeView === 'history' ? 'text-emerald-300 font-bold' : 'hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>
        </div>
      </div>
    </>
  );
};
