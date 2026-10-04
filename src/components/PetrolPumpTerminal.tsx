import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Building2, 
  AlertCircle, 
  Truck, 
  Phone, 
  MapPin, 
  CheckCircle, 
  Navigation, 
  Send, 
  Fuel, 
  Flame, 
  Radio, 
  Signal,
  Clock, 
  ExternalLink,
  ShieldCheck,
  Package,
  Layers,
  RefreshCw,
  Activity,
  Play,
  Pause,
  Zap,
  Volume2,
  VolumeX,
  BellRing,
  Sparkles
} from 'lucide-react';
import { PetrolStation, FuelAlert, DispatchUnit, FuelType } from '../types';
import { formatCoordinates, formatDistance, getGoogleMapsUrl } from '../utils/geo';
import { soundManager } from '../utils/audio';

interface PetrolPumpTerminalProps {
  station: PetrolStation;
  stations: PetrolStation[];
  onSelectStation: (stationId: string) => void;
  activeAlert: FuelAlert | null;
  distanceToRider: number;
  onAcknowledgeAlert: () => void;
  onAssignDispatch: (unit: DispatchUnit, fuelCan: '2L' | '5L' | '10L', customNote: string) => void;
  onUpdateDispatchStatus: (status: 'en_route' | 'arrived' | 'completed') => void;
  onSendStationMessage: (text: string) => void;
  onPollEmergencyAlerts?: () => FuelAlert | null;
  onSimulateExternalRequest?: (stationId: string) => void;
}

export const PetrolPumpTerminal: React.FC<PetrolPumpTerminalProps> = ({
  station,
  stations,
  onSelectStation,
  activeAlert,
  distanceToRider,
  onAcknowledgeAlert,
  onAssignDispatch,
  onUpdateDispatchStatus,
  onSendStationMessage,
  onPollEmergencyAlerts,
  onSimulateExternalRequest,
}) => {
  const [selectedUnitId, setSelectedUnitId] = useState<string>(station.dispatchUnits[0]?.id || '');
  const [selectedCan, setSelectedCan] = useState<'2L' | '5L' | '10L'>('5L');
  const [dispatchNote, setDispatchNote] = useState<string>('');
  const [operatorMsg, setOperatorMsg] = useState<string>('');
  const [isStationOnline, setIsStationOnline] = useState<boolean>(station.isOnline !== false);

  // Polling Mechanism State
  const [pollingIntervalMs, setPollingIntervalMs] = useState<number>(5000); // 5 seconds default
  const [isPollingActive, setIsPollingActive] = useState<boolean>(true);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [lastPolledAt, setLastPolledAt] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [pollHeartbeatCount, setPollHeartbeatCount] = useState<number>(0);
  const [lastAlertDetectedId, setLastAlertDetectedId] = useState<string | null>(null);

  // Mock Live Telemetry Connection & RSSI State
  // Fluctuates realistically between 3-4 bars (with occasional brief drop to 2 bars)
  // to reinforce the perception of an active outdoor cellular/IoT connection.
  const [networkQuality, setNetworkQuality] = useState<{
    bars: number; // 1 to 4 bars
    dbm: number;  // e.g. -62 dBm
    status: 'Excellent' | 'Good' | 'Fair' | 'Weak';
    protocol: '4G LTE' | 'IoT Cat-M1';
  }>({
    bars: 4,
    dbm: -64,
    status: 'Excellent',
    protocol: '4G LTE',
  });

  // Track previous alert to detect brand-new inbound requests via polling
  const prevAlertIdRef = useRef<string | null>(activeAlert?.id || null);

  const isAlertForThisStation = activeAlert && (activeAlert.targetStationId === station.id || !activeAlert.targetStationId);
  const isPendingAcknowledge = isAlertForThisStation && activeAlert.status === 'alert_sent';
  const isAwaitingDispatch = isAlertForThisStation && activeAlert.status === 'acknowledged_by_station';
  const isDispatched = isAlertForThisStation && ['dispatch_assigned', 'en_route', 'arrived', 'refueling_in_progress'].includes(activeAlert.status);

  /**
   * RF Telemetry Fluctuation Simulator:
   * Real-world cellular/IoT roadside connections experience natural multipath fading
   * and atmospheric attenuation (-54 dBm near urban cell towers to -88 dBm in rural highway fringes).
   * This periodic timer simulates natural signal variance (±3 dBm) to give dispatchers realistic
   * feedback on cellular link quality without artificial static values.
   */
  useEffect(() => {
    const jitterTimer = setInterval(() => {
      setNetworkQuality((prev) => {
        // Natural RF noise jitter (-3 to +3 dBm)
        const delta = Math.floor(Math.random() * 7) - 3;
        const targetDbm = Math.min(-54, Math.max(-88, prev.dbm + delta));
        let bars = 4;
        let status: 'Excellent' | 'Good' | 'Fair' | 'Weak' = 'Excellent';
        let protocol: '4G LTE' | 'IoT Cat-M1' = '4G LTE';

        // Categorize RSSI thresholds according to standard 3GPP cellular signal metrics:
        // >= -68 dBm: Excellent 4G LTE
        // -69 to -79 dBm: Good 4G LTE
        // <= -80 dBm: Fair/Marginal fallback to IoT Cat-M1 narrowband
        if (targetDbm <= -80) {
          bars = 2;
          status = 'Fair';
          protocol = 'IoT Cat-M1';
        } else if (targetDbm <= -68) {
          bars = 3;
          status = 'Good';
          protocol = '4G LTE';
        } else {
          bars = 4;
          status = 'Excellent';
          protocol = '4G LTE';
        }

        return { bars, dbm: targetDbm, status, protocol };
      });
    }, 4500);

    return () => clearInterval(jitterTimer);
  }, []);

  /**
   * Poll Execution Handler:
   * 1. Sets transient `isFetching` state for 300ms to drive the spinning network sync indicator in the UI.
   * 2. Increments `pollHeartbeatCount` and updates `lastPolledAt` with current local timestamp.
   * 3. Calls `onPollEmergencyAlerts` provided by parent to query global/shared event bus.
   * 4. Deduplicates audio chimes via `prevAlertIdRef`: only plays the incoming acoustic chime
   *    when a brand new alert ID appears, preventing auditory annoyance during continuous 5s polling cycles.
   */
  const executePoll = useCallback(() => {
    setIsFetching(true);
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLastPolledAt(nowStr);
    setPollHeartbeatCount((prev) => prev + 1);

    if (onPollEmergencyAlerts) {
      const polledAlert = onPollEmergencyAlerts();
      if (polledAlert && polledAlert.id !== prevAlertIdRef.current && polledAlert.status === 'alert_sent') {
        prevAlertIdRef.current = polledAlert.id;
        setLastAlertDetectedId(polledAlert.id);
        soundManager.playStationIncomingChime();
      }
    }

    setTimeout(() => {
      setIsFetching(false);
    }, 300);
  }, [onPollEmergencyAlerts]);

  /**
   * Periodic Polling Hook:
   * Registers a high-precision `setInterval` that triggers `executePoll()` every 5 seconds (5000ms default),
   * ensuring that incoming roadside distress signals hit the pump console without requiring manual page reload.
   * Cleans up the active timer on unmount or when the operator pauses auto-polling.
   */
  useEffect(() => {
    if (!isPollingActive) return;

    // Immediately trigger poll upon component mount or activation so operators see immediate telemetry
    executePoll();

    const intervalTimer = setInterval(() => {
      if (onPollEmergencyAlerts) {
        onPollEmergencyAlerts();
      }
      executePoll();
    }, pollingIntervalMs || 5000);

    return () => {
      clearInterval(intervalTimer);
    };
  }, [isPollingActive, pollingIntervalMs, onPollEmergencyAlerts, executePoll]);

  /**
   * Cross-Component Alert Synchronizer:
   * Catches alerts pushed via direct props or React state transitions outside the poll loop,
   * triggering the incoming chime and updating reference IDs.
   */
  useEffect(() => {
    if (activeAlert && activeAlert.id !== prevAlertIdRef.current && activeAlert.status === 'alert_sent') {
      prevAlertIdRef.current = activeAlert.id;
      setLastAlertDetectedId(activeAlert.id);
      soundManager.playStationIncomingChime();
    } else if (!activeAlert) {
      prevAlertIdRef.current = null;
    }
  }, [activeAlert]);

  const handleDispatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const unit = station.dispatchUnits.find((u) => u.id === selectedUnitId) || station.dispatchUnits[0];
    if (!unit) return;
    onAssignDispatch(unit, selectedCan, dispatchNote);
  };

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!operatorMsg.trim()) return;
    onSendStationMessage(operatorMsg.trim());
    setOperatorMsg('');
  };

  const quickAlertTemplates = [
    'Mobile fuel unit has departed station. Look out for hazard lights.',
    'Driver is 2 minutes away on the shoulder lane.',
    'Driver has arrived at your vehicle. Commencing safety refueling.',
    'Fuel filled successfully. Payment received, have a safe trip!',
  ];

  return (
    <div className="petrol-pump-terminal-ui space-y-4">
      {/* Automated Polling Status & Radar Telemetry Bar */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-neutral-900 to-cyan-950/40 border border-emerald-500/30 rounded-2xl p-3 sm:p-4 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Active Polling Status Badge with small pulsing indicator using animate-pulse */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-950/90 border border-emerald-500/40 shadow-inner">
            <span className="relative flex h-3 w-3 items-center justify-center">
              {isPollingActive ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 animate-pulse" />
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
              )}
            </span>
            <span className="font-bold text-xs flex items-center gap-1.5">
              {isPollingActive ? (
                <>
                  <span className="text-emerald-400">Polling Active</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono animate-pulse">
                    5s interval
                  </span>
                </>
              ) : (
                <span className="text-amber-400">Polling Paused</span>
              )}
            </span>
          </div>

          {/* Dedicated 'Last Checked' Timestamp Display Element */}
          <div className="petrol-terminal-last-checked flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-950/90 border border-cyan-500/40 text-neutral-300 shadow-inner">
            <Clock className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span className="text-neutral-400 font-medium">Last Checked:</span>
            <strong className="font-mono font-bold text-cyan-300 tracking-wide text-xs">
              {lastPolledAt}
            </strong>
            <span className="text-neutral-700">|</span>
            <span className="font-mono text-[11px] text-neutral-400">Pulse #{pollHeartbeatCount}</span>
          </div>

          {/* Visual Signal Strength & RSSI Telemetry Indicator */}
          <div 
            className="petrol-terminal-rssi flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-950/90 border border-neutral-800 hover:border-cyan-500/40 text-neutral-300 shadow-inner transition-colors"
            title={`Telemetry Signal Strength (RSSI): ${networkQuality.dbm} dBm (${networkQuality.status}) via ${networkQuality.protocol}`}
            aria-label={`Signal strength: ${networkQuality.bars} of 4 bars, ${networkQuality.dbm} dBm`}
          >
            {/* 4-Bar RSSI Ladder Indicator */}
            <div className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
              {[1, 2, 3, 4].map((barIndex) => {
                const isActive = barIndex <= networkQuality.bars;
                const isWeak = networkQuality.bars <= 2;
                return (
                  <span
                    key={barIndex}
                    style={{ height: `${barIndex * 3 + 2}px` }}
                    className={`w-1 rounded-xs transition-all duration-300 ${
                      isActive
                        ? isWeak
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                        : 'bg-neutral-800'
                    } ${barIndex === networkQuality.bars && isActive ? 'animate-pulse' : ''}`}
                  />
                );
              })}
            </div>

            {/* Decibel & Protocol Readout */}
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="text-neutral-400 font-medium">RSSI:</span>
              <strong className="font-mono font-bold text-cyan-300">
                {networkQuality.dbm} dBm
              </strong>
              <span className="text-neutral-700">|</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-semibold bg-neutral-900 text-neutral-400 border border-neutral-800">
                {networkQuality.protocol}
              </span>
            </div>
          </div>

          {/* Syncing indicator */}
          {isFetching ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-cyan-300 animate-pulse font-mono px-2.5 py-1 rounded-lg bg-cyan-950/70 border border-cyan-700/60 shadow-sm">
              <RefreshCw className="w-3 h-3 animate-spin text-cyan-400" />
              <span>Checking network queue...</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400/80 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Terminal synced</span>
            </span>
          )}
        </div>

        {/* Polling Controls & Quick Sync */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          {/* Interval selectors */}
          <div className="flex items-center bg-neutral-950 rounded-lg p-0.5 border border-neutral-800 text-[11px]">
            {[
              { label: '2s', ms: 2000 },
              { label: '3s', ms: 3000 },
              { label: '5s', ms: 5000 },
            ].map((opt) => (
              <button
                key={opt.ms}
                onClick={() => {
                  setPollingIntervalMs(opt.ms);
                  setIsPollingActive(true);
                }}
                className={`px-2 py-0.5 rounded font-mono font-semibold transition-colors cursor-pointer ${
                  isPollingActive && pollingIntervalMs === opt.ms
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title={`Poll for new emergency alerts every ${opt.ms / 1000} seconds`}
              >
                {opt.label}
              </button>
            ))}

            <button
              onClick={() => setIsPollingActive(!isPollingActive)}
              className={`px-2 py-0.5 rounded font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                !isPollingActive
                  ? 'bg-amber-500 text-neutral-950 font-bold'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title={isPollingActive ? 'Pause auto-polling' : 'Resume auto-polling'}
            >
              {isPollingActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isPollingActive ? 'Pause' : 'Resume'}</span>
            </button>
          </div>

          {/* Sync Now button */}
          <button
            onClick={executePoll}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-neutral-200 border border-neutral-800 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
            title="Force immediate check without waiting for next poll cycle"
          >
            <RefreshCw className={`w-3 h-3 ${isFetching ? 'animate-spin text-cyan-400' : 'text-neutral-400'}`} />
            <span>Sync Now</span>
          </button>

          {/* Test Distress Signal Simulation */}
          {onSimulateExternalRequest && (
            <button
              onClick={() => onSimulateExternalRequest(station.id)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white border border-blue-400/30 text-[11px] font-bold transition-all cursor-pointer shadow-sm"
              title="Simulate external stranded vehicle transmitting distress signal to test polling detection"
            >
              <Zap className="w-3 h-3 text-amber-300 animate-pulse" />
              <span>Simulate SOS</span>
            </button>
          )}
        </div>
      </div>

      {/* Station Terminal Header Card */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-sm">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  {station.name}
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-blue-950 text-blue-300 border border-blue-800 shadow-sm">
                  Station Terminal Software
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-cyan-950/60 text-cyan-300 border border-cyan-800/60 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-cyan-400" />
                  <span>Last Checked: {lastPolledAt}</span>
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-neutral-900 text-neutral-300 border border-neutral-800 flex items-center gap-1.5" title={`Signal: ${networkQuality.status} (${networkQuality.dbm} dBm)`}>
                  <Signal className={`w-3 h-3 ${networkQuality.bars <= 2 ? 'text-amber-400' : 'text-emerald-400'} animate-pulse`} />
                  <span className="font-mono text-[11px] text-neutral-300">{networkQuality.dbm} dBm</span>
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                {station.address} • Hotline: {station.phone}
              </p>
            </div>
          </div>

          {/* Station Switcher & Online Toggle */}
          <div className="flex items-center gap-2">
            <select
              value={station.id}
              onChange={(e) => onSelectStation(e.target.value)}
              className="bg-neutral-950 border border-neutral-800 text-neutral-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
            >
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.brand}: {s.name.slice(0, 22)}...
                </option>
              ))}
            </select>

            <button
              onClick={() => setIsStationOnline(!isStationOnline)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isStationOnline 
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800 shadow-sm' 
                  : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isStationOnline ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              <span>{isStationOnline ? 'Station Online' : 'Standby'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ACTIVE INCOMING INCIDENT CONSOLE */}
      {isAlertForThisStation && activeAlert && activeAlert.status !== 'completed' && activeAlert.status !== 'cancelled' ? (
        <div className="rounded-2xl p-4 sm:p-5 border border-amber-500/40 bg-gradient-to-br from-amber-950/25 via-neutral-900 to-neutral-900 shadow-xl space-y-4">
          {/* Urgency Alert Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-900/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-neutral-950 flex items-center justify-center animate-pulse font-bold shadow-md shadow-amber-500/20">
                <AlertCircle className="w-5 h-5 text-neutral-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500 text-neutral-950 uppercase tracking-wider">
                    INCOMING DRY FUEL EMERGENCY
                  </span>
                  <span className="text-xs text-amber-300 font-mono">
                    Dist: ~{formatDistance(distanceToRider)}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                    Auto-Polled
                  </span>
                </div>
                <p className="text-xs text-neutral-300 mt-0.5">
                  Vehicle stranded with empty tank. Requires mobile roadside fuel delivery.
                </p>
              </div>
            </div>

            {/* Acknowledge Button */}
            {isPendingAcknowledge && (
              <button
                id="station-ack-btn"
                onClick={onAcknowledgeAlert}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-lg shadow-amber-500/20 transition-transform active:scale-95 cursor-pointer animate-pulse"
              >
                <CheckCircle className="w-4 h-4" />
                <span>ACKNOWLEDGE & ACCEPT INCIDENT</span>
              </button>
            )}
          </div>

          {/* Incident Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* Stranded Rider Info */}
            <div className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-2">
              <span className="text-neutral-400 font-semibold uppercase tracking-wider block">
                Stranded Rider & Vehicle
              </span>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">{activeAlert.riderName}</span>
                <a
                  href={`tel:${activeAlert.riderPhone}`}
                  className="flex items-center gap-1 text-blue-400 hover:underline font-mono"
                >
                  <Phone className="w-3 h-3" />
                  {activeAlert.riderPhone}
                </a>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-neutral-500 block">Vehicle:</span>
                  <span className="text-neutral-200 font-medium">{activeAlert.bikeModel}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Plate:</span>
                  <span className="text-neutral-200 font-mono">{activeAlert.licensePlate}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Required Fuel:</span>
                  <span className="text-amber-400 font-semibold">{activeAlert.fuelType}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Requested Amount:</span>
                  <span className="text-cyan-400 font-bold">{activeAlert.requestedFuelLiters} Liters</span>
                </div>
              </div>
            </div>

            {/* GPS Location Transmitted */}
            <div className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400 font-semibold uppercase tracking-wider">
                  GPS Location Transmitted
                </span>
                <span className="text-emerald-400 font-mono">
                  {formatDistance(distanceToRider)} from station
                </span>
              </div>
              <p className="text-sm font-semibold text-white">
                {activeAlert.location.address}
              </p>
              {activeAlert.location.landmark && (
                <p className="text-xs text-neutral-400">
                  Landmark: <span className="text-neutral-200">{activeAlert.location.landmark}</span>
                </p>
              )}
              <div className="flex items-center justify-between pt-1 font-mono text-neutral-300">
                <span>{formatCoordinates(activeAlert.location.latitude, activeAlert.location.longitude)}</span>
                <a
                  href={getGoogleMapsUrl(activeAlert.location.latitude, activeAlert.location.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Map</span>
                </a>
              </div>
            </div>
          </div>

          {/* DISPATCH ACTION FORM (When acknowledged) */}
          {isAwaitingDispatch && (
            <form onSubmit={handleDispatchSubmit} className="p-4 rounded-xl bg-neutral-950/80 border border-amber-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-amber-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Dispatch Emergency Mobile Fuel Unit to Rider
                  </h4>
                </div>
                <span className="text-xs text-amber-400">
                  Will transmit instant alert to Customer's Dashboard
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {/* Unit Picker */}
                <div>
                  <label className="text-neutral-400 block mb-1">Select Driver / Vehicle:</label>
                  <select
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-lg p-2 focus:outline-none focus:border-amber-500"
                  >
                    {station.dispatchUnits.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.driverName} ({unit.vehicleType} - {unit.vehiclePlate})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Fuel Can Size */}
                <div>
                  <label className="text-neutral-400 block mb-1">Emergency Jerry Can Size:</label>
                  <div className="flex gap-2">
                    {(['2L', '5L', '10L'] as const).map((can) => (
                      <button
                        type="button"
                        key={can}
                        onClick={() => setSelectedCan(can)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          selectedCan === can
                            ? 'bg-amber-500 text-neutral-950 border-amber-500'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                        }`}
                      >
                        {can}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dispatch Button */}
                <div className="flex items-end">
                  <button
                    id="station-dispatch-submit-btn"
                    type="submit"
                    className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-md transition-transform active:scale-95 cursor-pointer"
                  >
                    Dispatch Now & Alert Customer
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ACTIVE DISPATCH PROGRESS TRACKER */}
          {isDispatched && activeAlert.assignedUnit && (
            <div className="p-4 rounded-xl bg-neutral-950/80 border border-blue-500/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-blue-400" />
                  <div>
                    <span className="text-xs font-bold text-white">
                      Unit Dispatched: {activeAlert.assignedUnit.driverName} ({activeAlert.assignedUnit.vehiclePlate})
                    </span>
                    <span className="text-[11px] text-blue-300 ml-2">
                      Carrying: {selectedCan} {activeAlert.fuelType} • ETA ~{activeAlert.assignedUnit.etaMinutes} mins
                    </span>
                  </div>
                </div>

                {/* Step updater controls */}
                <div className="flex items-center gap-1.5">
                  {activeAlert.status === 'dispatch_assigned' && (
                    <button
                      onClick={() => onUpdateDispatchStatus('en_route')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                    >
                      Update: Driver En Route
                    </button>
                  )}
                  {activeAlert.status === 'en_route' && (
                    <button
                      onClick={() => onUpdateDispatchStatus('arrived')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-colors cursor-pointer"
                    >
                      Update: Arrived at Vehicle
                    </button>
                  )}
                  {activeAlert.status === 'arrived' && (
                    <button
                      onClick={() => onUpdateDispatchStatus('completed')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
                    >
                      Complete Refueling & Finish Rescue
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Station Operator Comms / Quick Alerts to Rider */}
          <div className="pt-2 border-t border-neutral-800/80">
            <span className="text-neutral-400 text-xs font-semibold uppercase tracking-wider block mb-2">
              Send Alert Message From Station Software To Customer's Dashboard
            </span>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {quickAlertTemplates.map((template, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSendStationMessage(template)}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 text-left transition-colors cursor-pointer"
                >
                  "{template.slice(0, 38)}..."
                </button>
              ))}
            </div>

            <form onSubmit={handleSendCustomMessage} className="flex gap-2">
              <input
                type="text"
                value={operatorMsg}
                onChange={(e) => setOperatorMsg(e.target.value)}
                placeholder="Type official station dispatch message to customer..."
                className="flex-1 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={!operatorMsg.trim()}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs disabled:opacity-50 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Alert</span>
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Standby Monitoring Card */
        <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 text-center space-y-3 shadow-inner">
          <div className="relative w-14 h-14 mx-auto flex items-center justify-center">
            {isPollingActive && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-2xl bg-emerald-500/20 opacity-75" />
            )}
            <div className="w-12 h-12 rounded-xl bg-neutral-800 text-neutral-400 flex items-center justify-center shadow-lg border border-neutral-700">
              <Radio className={`w-6 h-6 ${isPollingActive ? 'text-emerald-400 animate-pulse' : 'text-neutral-500'}`} />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white flex items-center justify-center gap-2">
              <span>Emergency Radar & Distress Channel Active</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                Auto-Sync {pollingIntervalMs / 1000}s
              </span>
            </h3>
            <p className="text-xs text-neutral-400 max-w-md mx-auto mt-1">
              Station is actively polling every {pollingIntervalMs / 1000}s for incoming roadside dry-fuel requests within a 15 km radius. When a customer's vehicle runs dry, their distress ticket will strobe here automatically without any manual page refresh.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
            <button
              onClick={executePoll}
              disabled={isFetching}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-blue-400' : ''}`} />
              <span>Poll Now ({lastPolledAt})</span>
            </button>

            {onSimulateExternalRequest && (
              <button
                onClick={() => onSimulateExternalRequest(station.id)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold transition-all cursor-pointer shadow-md shadow-indigo-950/40"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                <span>Simulate Inbound Roadside SOS</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Station Capacity, Inventory & Fleet Status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Emergency Fuel Cans Inventory */}
        <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-amber-400" />
              Emergency Cans
            </span>
            <span className="text-emerald-400 font-mono font-bold">In Stock</span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
            <div className="p-2 rounded bg-neutral-950 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px]">2L Can</span>
              <span className="font-bold text-white">{station.availableCans['2L']} left</span>
            </div>
            <div className="p-2 rounded bg-neutral-950 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px]">5L Can</span>
              <span className="font-bold text-white">{station.availableCans['5L']} left</span>
            </div>
            <div className="p-2 rounded bg-neutral-950 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px]">10L Can</span>
              <span className="font-bold text-white">{station.availableCans['10L']} left</span>
            </div>
          </div>
        </div>

        {/* Station Rescue Fleet */}
        <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-400" />
              Active Rescue Units
            </span>
            <span className="text-blue-400 font-mono">{station.dispatchUnits.length} Ready</span>
          </div>
          <div className="space-y-1.5 pt-1 text-xs">
            {station.dispatchUnits.map((unit) => (
              <div key={unit.id} className="p-1.5 rounded bg-neutral-950 border border-neutral-800 flex items-center justify-between text-[11px]">
                <span className="font-medium text-neutral-200">{unit.driverName}</span>
                <span className="text-neutral-400 font-mono">{unit.vehiclePlate}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Station Pricing & Response */}
        <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
              <Fuel className="w-4 h-4 text-emerald-400" />
              Fuel Tariffs
            </span>
            <span className="text-neutral-400 text-[11px]">Avg ETA: {station.responseTimeAvgMin}m</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-neutral-300">
            <div className="p-1.5 rounded bg-neutral-950 border border-neutral-800 flex justify-between">
              <span className="text-neutral-400">Petrol 95:</span>
              <span className="font-mono text-white">₹{station.fuelPrices['Petrol 95']}/L</span>
            </div>
            <div className="p-1.5 rounded bg-neutral-950 border border-neutral-800 flex justify-between">
              <span className="text-neutral-400">Petrol 91:</span>
              <span className="font-mono text-white">₹{station.fuelPrices['Petrol 91']}/L</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
