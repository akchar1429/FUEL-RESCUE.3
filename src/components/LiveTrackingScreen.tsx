import React, { useState } from 'react';
import { 
  FuelAlert, 
  PetrolStation, 
  BikeTelemetry, 
  PaymentMethod 
} from '../types';
import { 
  Phone, 
  Navigation, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Truck, 
  ShieldAlert, 
  MessageSquare, 
  Send, 
  Copy, 
  Check, 
  Share2, 
  X, 
  ExternalLink,
  CreditCard,
  User,
  Fuel,
  Radio
} from 'lucide-react';
import { formatCoordinates, formatDistance, getGoogleMapsUrl } from '../utils/geo';

interface LiveTrackingScreenProps {
  activeAlert: FuelAlert;
  station: PetrolStation | null;
  distanceToStation: number;
  onSendMessage: (text: string) => void;
  onCancelAlert: () => void;
  onSimulateRefuel: () => void;
  onOpenShareModal: () => void;
}

export const LiveTrackingScreen: React.FC<LiveTrackingScreenProps> = ({
  activeAlert,
  station,
  distanceToStation,
  onSendMessage,
  onCancelAlert,
  onSimulateRefuel,
  onOpenShareModal,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const steps = [
    { key: 'alert_sent', label: 'Request Created', desc: 'Distress broadcasted to network' },
    { key: 'searching_provider', label: 'Searching Provider', desc: 'Locating closest available fuel station' },
    { key: 'acknowledged_by_station', label: 'Provider Accepted', desc: 'Station accepted emergency dispatch' },
    { key: 'dispatch_assigned', label: 'Runner Assigned', desc: 'Vehicle prepped with fuel dispenser' },
    { key: 'en_route', label: 'On The Way', desc: 'Driver en route with emergency fuel can' },
    { key: 'arrived', label: 'Driver Arrived', desc: 'Runner on scene at your coordinates' },
    { key: 'refueling_in_progress', label: 'Fueling In Progress', desc: 'Pouring fuel into vehicle tank' },
    { key: 'completed', label: 'Fuel Delivered', desc: 'Rescue complete & verified' },
  ];

  const getStepProgressIndex = (status: string) => {
    switch (status) {
      case 'alert_sent': return 0;
      case 'searching_provider': return 1;
      case 'acknowledged_by_station': return 2;
      case 'dispatch_assigned': return 3;
      case 'en_route': return 4;
      case 'arrived': return 5;
      case 'refueling_in_progress': return 6;
      case 'completed': return 7;
      default: return 0;
    }
  };

  const currentIdx = getStepProgressIndex(activeAlert.status);

  const handleCopyLocation = () => {
    const text = `${activeAlert.location.latitude.toFixed(6)}, ${activeAlert.location.longitude.toFixed(6)}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          // Clipboard write may be restricted in non-HTTPS or sandboxed frames
        });
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  const quickMessages = [
    'I am waiting at the selected location.',
    'I have moved slightly from the original location.',
    'Please call me when you arrive.',
    'Hazard lights are blinking on vehicle.',
    'I am behind the yellow highway barrier.',
  ];

  const runner = activeAlert.assignedUnit;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Emergency Status Banner */}
      <div className="bg-forest-900 border border-forest-800 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
              <Truck className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-sage-400">Request #{activeAlert.id}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-amber-950/90 text-amber-300 border border-amber-700/70">
                  {activeAlert.status.replace(/_/g, ' ')}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                {activeAlert.status === 'completed'
                  ? 'Emergency Fuel Rescue Completed'
                  : runner
                  ? `Rescue Unit En Route (${runner.driverName})`
                  : 'Matching Nearest Fuel Rescue Station...'}
              </h2>
              <p className="text-xs text-sage-400 mt-0.5">
                {activeAlert.bikeModel} ({activeAlert.licensePlate}) • {activeAlert.requestedFuelLiters}L of {activeAlert.fuelType}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={onOpenShareModal}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-forest-800 hover:bg-forest-700 text-emerald-50 text-xs font-semibold border border-forest-700 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Share Location</span>
            </button>
            <button
              onClick={() => setShowCancelConfirm(true)}
              className="px-3 py-2 rounded-xl bg-forest-950 hover:bg-amber-950/60 text-sage-400 hover:text-amber-300 text-xs font-semibold border border-forest-800 hover:border-amber-700/60 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Horizontal Visual Progress Tracker */}
        <div className="mt-6 pt-6 border-t border-forest-800/80">
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center">
            {steps.map((st, i) => {
              const isPast = i < currentIdx;
              const isCurrent = i === currentIdx;
              return (
                <div key={st.key} className="flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isPast
                        ? 'bg-emerald-500 text-forest-950'
                        : isCurrent
                        ? 'bg-amber-400 text-forest-950 ring-4 ring-amber-400/25 animate-pulse'
                        : 'bg-forest-800 text-sage-500'
                    }`}
                  >
                    {isPast ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                  </div>
                  <span
                    className={`text-[10px] mt-1.5 font-bold leading-tight line-clamp-2 ${
                      isCurrent ? 'text-amber-300' : isPast ? 'text-emerald-400' : 'text-sage-500'
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Details Grid: Provider Card & Location/Pricing Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Assigned Provider & Driver */}
        <div className="bg-forest-900 border border-forest-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Assigned Rescue Provider
            </span>
            {station && (
              <span className="text-xs text-sage-400 font-mono">
                {formatDistance(distanceToStation)} away
              </span>
            )}
          </div>

          {runner ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/35 flex items-center justify-center text-lg font-bold">
                  {runner.driverName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{runner.driverName}</h3>
                  <p className="text-xs text-sage-400">
                    {runner.vehicleType} • <span className="font-mono text-sage-300">{runner.vehiclePlate}</span>
                  </p>
                  <p className="text-xs text-emerald-400 font-semibold mt-0.5">
                    Carrying {runner.fuelCarriedLiters}L {runner.fuelType}
                  </p>
                </div>
              </div>

              {/* Call Runner Button */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`tel:${runner.driverPhone}`}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Driver</span>
                </a>
                {station && (
                  <a
                    href={`tel:${station.phone}`}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-forest-800 hover:bg-forest-700 text-emerald-50 font-semibold text-xs border border-forest-700 transition-colors"
                  >
                    <span>Station Desk</span>
                  </a>
                )}
              </div>

              <div className="p-3 bg-forest-950 rounded-xl border border-forest-800/80 flex items-center justify-between text-xs">
                <div>
                  <span className="text-sage-500 block text-[11px]">Estimated Arrival</span>
                  <span className="text-white font-bold text-sm">~{runner.etaMinutes} mins</span>
                </div>
                <div className="text-right">
                  <span className="text-sage-500 block text-[11px]">Provider Station</span>
                  <span className="text-sage-300 font-medium">{station?.name || 'Emergency Station'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center space-y-3 bg-forest-950 rounded-xl border border-forest-800">
              <Radio className="w-8 h-8 text-amber-400 mx-auto animate-pulse" />
              <div>
                <h4 className="text-sm font-bold text-white">Transmitting to {station?.name || 'Nearest Fuel Station'}</h4>
                <p className="text-xs text-sage-400 mt-1 max-w-xs mx-auto">
                  The station terminal is alerted with your live GPS pin and preparing the closest available runner.
                </p>
              </div>
            </div>
          )}

          {/* Quick Simulation Help if user wants to advance status */}
          <div className="border-t border-forest-800/80 pt-3 flex items-center justify-between text-xs text-sage-400">
            <span>Testing Mode Simulator:</span>
            <button
              onClick={onSimulateRefuel}
              className="text-amber-400 hover:underline font-semibold cursor-pointer"
            >
              Simulate Complete Refuel &gt;
            </button>
          </div>
        </div>

        {/* Card 2: Roadside Location & Payment Breakdown */}
        <div className="bg-forest-900 border border-forest-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              Stranded Location
            </span>
            <button
              onClick={handleCopyLocation}
              className="text-xs text-sage-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy GPS'}</span>
            </button>
          </div>

          <div className="p-3 bg-forest-950 rounded-xl border border-forest-800 space-y-1">
            <div className="text-xs font-bold text-white">{activeAlert.location.address}</div>
            {activeAlert.location.landmark && (
              <div className="text-xs text-sage-400">Landmark: {activeAlert.location.landmark}</div>
            )}
            <div className="text-[11px] font-mono text-sage-500 pt-1">
              {formatCoordinates(activeAlert.location.latitude, activeAlert.location.longitude)}
            </div>
            <a
              href={getGoogleMapsUrl(activeAlert.location.latitude, activeAlert.location.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:underline pt-1"
            >
              <span>Open in Google Maps Navigation</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Payment & Invoice Breakdown */}
          {activeAlert.payment ? (
            <div className="p-3 bg-forest-950 rounded-xl border border-forest-800 space-y-1.5 text-xs">
              <span className="text-sage-400 font-bold uppercase tracking-wider text-[10px] block mb-1">
                Order & Billing Details
              </span>
              <div className="flex justify-between text-sage-300">
                <span>Fuel ({activeAlert.requestedFuelLiters}L {activeAlert.fuelType}):</span>
                <span className="font-mono">₹{activeAlert.payment.fuelCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sage-300">
                <span>Emergency Delivery Fee:</span>
                <span className="font-mono">₹{activeAlert.payment.deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sage-300">
                <span>Service & Dispatch:</span>
                <span className="font-mono">₹{activeAlert.payment.serviceFee.toFixed(2)}</span>
              </div>
              <div className="border-t border-forest-800 pt-1 flex justify-between font-bold text-white">
                <span>Total Amount:</span>
                <span className="text-amber-400 font-mono">₹{activeAlert.payment.totalAmount.toFixed(2)}</span>
              </div>
              <div className="text-[10px] text-sage-400 pt-1">
                Payment: <span className="font-semibold text-emerald-50 capitalize">{activeAlert.payment.paymentMethod.replace(/_/g, ' ')}</span>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-forest-950 rounded-xl border border-forest-800 text-xs text-sage-400">
              Estimated Total: <span className="font-bold text-white font-mono">₹734.00</span> (Pay driver via card, cash, or UPI on arrival)
            </div>
          )}
        </div>
      </div>

      {/* Two-Way Emergency Chat & Quick Status Messages */}
      <div className="bg-forest-900 border border-forest-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Live Roadside Chat with Dispatcher & Runner</h3>
          </div>
          <span className="text-[11px] text-sage-500">End-to-end encrypted dispatch channel</span>
        </div>

        {/* Quick Message Chips */}
        <div>
          <span className="text-[11px] text-sage-400 block mb-1.5">Pre-written Emergency Quick Responses:</span>
          <div className="flex flex-wrap gap-1.5">
            {quickMessages.map((msg, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSendMessage(msg)}
                className="px-2.5 py-1 rounded-lg text-xs bg-forest-950 hover:bg-forest-800 text-sage-300 border border-forest-800 hover:border-emerald-700/60 transition-colors cursor-pointer"
              >
                {msg}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Feed */}
        <div className="p-3 bg-forest-950 rounded-xl border border-forest-800 max-h-52 overflow-y-auto space-y-2.5">
          {activeAlert.messages.map((m) => {
            const isMe = m.sender === 'rider';
            const isSys = m.sender === 'system';
            return (
              <div
                key={m.id}
                className={`flex flex-col text-xs ${
                  isSys ? 'items-center my-1' : isMe ? 'items-end' : 'items-start'
                }`}
              >
                {isSys ? (
                  <div className="text-[11px] text-sage-400 bg-forest-900 border border-forest-800 px-3 py-1 rounded-full font-mono">
                    {m.text}
                  </div>
                ) : (
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 ${
                      isMe
                        ? 'bg-emerald-500/15 text-emerald-100 border border-emerald-500/35'
                        : 'bg-forest-800 text-emerald-50 border border-forest-700'
                    }`}
                  >
                    <div className="text-[10px] text-sage-400 font-semibold mb-0.5">{m.senderName}</div>
                    <div>{m.text}</div>
                    <div className="text-[9px] text-sage-400 text-right mt-1">{m.timestamp}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Chat Input Box */}
        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Type note to emergency dispatch runner..."
            className="flex-1 px-3.5 py-2 text-xs bg-forest-950 border border-forest-800 rounded-xl text-white placeholder-sage-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={!chatInput.trim()}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-forest-950 font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* Cancel Confirmation Dialog */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-forest-900 border border-forest-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/35 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Cancel Fuel Rescue?</h3>
                <p className="text-xs text-sage-400">Are you sure? Your assigned runner will be recalled.</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-forest-800 text-sage-300 hover:bg-forest-700 transition-colors cursor-pointer"
              >
                Keep Request
              </button>
              <button
                onClick={() => {
                  setShowCancelConfirm(false);
                  onCancelAlert();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-forest-950 transition-colors cursor-pointer"
              >
                Yes, Cancel Rescue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
