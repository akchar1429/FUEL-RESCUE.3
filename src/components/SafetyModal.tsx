import React, { useState } from 'react';
import { 
  X, 
  LifeBuoy, 
  Phone, 
  AlertTriangle, 
  ShieldAlert, 
  Share2, 
  ExternalLink,
  Flame,
  CheckCircle2,
  Lightbulb
} from 'lucide-react';
import { UserProfile, LocationData } from '../types';
import { generateSosShareText, getGoogleMapsUrl } from '../utils/geo';

interface SafetyModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  currentLocation: LocationData;
}

export const SafetyModal: React.FC<SafetyModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  currentLocation,
}) => {
  const [isFlashing, setIsFlashing] = useState(false);

  if (!isOpen) return null;

  const sosText = generateSosShareText(
    userProfile.name,
    userProfile.savedVehicles[0]?.model || 'Stranded Motorist',
    userProfile.savedVehicles[0]?.licensePlate || 'VEHICLE',
    currentLocation,
    'Emergency Fuel Rescue'
  );

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(sosText)}`;
  const gmapsUrl = getGoogleMapsUrl(currentLocation.latitude, currentLocation.longitude);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className={`bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh] ${
        isFlashing ? 'ring-8 ring-amber-500/80 animate-pulse' : ''
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-800 bg-neutral-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Emergency Safety & Roadside Protocols</h3>
              <p className="text-xs text-neutral-400">Direct crisis helplines and stranded motorist safety checklist</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs">
          {/* Emergency Helplines Direct Dial */}
          <div className="space-y-2">
            <span className="font-bold uppercase tracking-wider text-rose-400 block text-[11px]">
              National Crisis Direct Contacts
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href="tel:112"
                className="flex items-center justify-between p-3 rounded-xl bg-rose-950/60 border border-rose-800 hover:bg-rose-900/80 text-rose-200 transition-colors"
              >
                <div>
                  <div className="font-bold text-sm text-white">112 / 911</div>
                  <div className="text-[10px] text-rose-300">National Emergency Services</div>
                </div>
                <Phone className="w-4 h-4 text-rose-400" />
              </a>

              <a
                href="tel:1033"
                className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800 hover:bg-neutral-800 text-neutral-200 transition-colors"
              >
                <div>
                  <div className="font-bold text-sm text-white">Highway Police (1033)</div>
                  <div className="text-[10px] text-neutral-400">Expressway Patrol & Medical</div>
                </div>
                <Phone className="w-4 h-4 text-amber-400" />
              </a>
            </div>
          </div>

          {/* Emergency Contact Quick Call */}
          {userProfile.emergencyContactPhone && (
            <div className="p-3.5 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block">Personal Emergency Contact</span>
                  <div className="text-sm font-bold text-white">{userProfile.emergencyContactName} ({userProfile.emergencyContactRelation})</div>
                </div>
                <a
                  href={`tel:${userProfile.emergencyContactPhone}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {userProfile.emergencyContactPhone}</span>
                </a>
              </div>
            </div>
          )}

          {/* Roadside Safety Protocol Checklist */}
          <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Lightbulb className="w-4 h-4" />
              <span>Stranded Motorist Safety Checklist:</span>
            </div>

            <ul className="space-y-2 text-neutral-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Turn on Hazard Lights:</strong> Keep hazard warning flashers on to alert approaching traffic.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Stay Behind Guardrail:</strong> Never remain seated on highway travel lanes; stand on the grassy verge behind crash barriers.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Place Warning Triangle:</strong> If available, place reflective triangle 50 meters behind your vehicle.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Wear Reflective Gear:</strong> At night or in low visibility, wear high-visibility vest or reflective clothing.</span>
              </li>
            </ul>
          </div>

          {/* Screen Flashlight / Hazard Beacon Simulator */}
          <div className="p-3.5 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between">
            <div>
              <div className="font-bold text-white">Emergency Screen Strobe Beacon</div>
              <div className="text-[11px] text-neutral-400">Flashes high-contrast amber beacon to signal oncoming assistance runner</div>
            </div>
            <button
              onClick={() => setIsFlashing(!isFlashing)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isFlashing ? 'bg-amber-400 text-neutral-950 animate-pulse' : 'bg-neutral-800 text-neutral-300'
              }`}
            >
              {isFlashing ? 'STOP FLASHING' : 'START BEACON'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-950 flex justify-between items-center">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-amber-400 hover:underline font-semibold"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Broadcast WhatsApp SOS</span>
          </a>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
