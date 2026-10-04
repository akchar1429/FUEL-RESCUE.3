import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  Truck, 
  IndianRupee, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ShieldCheck, 
  ToggleLeft, 
  ToggleRight, 
  AlertTriangle,
  RefreshCw,
  Search,
  Fuel
} from 'lucide-react';
import { PetrolStation, FuelAlert, RequestHistoryItem } from '../types';

interface AdminDashboardProps {
  stations: PetrolStation[];
  onToggleStationOnline: (stationId: string) => void;
  activeAlert: FuelAlert | null;
  history: RequestHistoryItem[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  stations,
  onToggleStationOnline,
  activeAlert,
  history,
}) => {
  const [stationSearch, setStationSearch] = useState('');

  const completedCount = history.filter(h => h.status === 'completed').length + (activeAlert?.status === 'completed' ? 1 : 0);
  const cancelledCount = history.filter(h => h.status === 'cancelled').length;
  const activeCount = activeAlert && activeAlert.status !== 'completed' && activeAlert.status !== 'cancelled' ? 1 : 0;
  const totalRevenue = history
    .filter(h => h.status === 'completed')
    .reduce((sum, h) => sum + h.totalAmount, 0) + (activeAlert?.payment?.totalAmount || 0);

  const onlineStations = stations.filter(s => s.isOnline !== false);

  const filteredStations = stations.filter(s =>
    s.name.toLowerCase().includes(stationSearch.toLowerCase()) ||
    s.brand.toLowerCase().includes(stationSearch.toLowerCase()) ||
    s.address.toLowerCase().includes(stationSearch.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-white">FUEL-RESCUE Central Dispatch & Fleet Admin</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Live Fleet Monitor
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            Real-time management of emergency petrol station providers, runner units, and active rescue requests
          </p>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Active Rescue Requests</span>
            <Activity className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-mono">
            {activeCount}
          </div>
          <div className="text-[11px] text-neutral-500">
            {activeCount > 0 ? '1 distress ticket currently in progress' : 'All clear on roadside channels'}
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Completed Missions</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-mono">
            {completedCount}
          </div>
          <div className="text-[11px] text-emerald-400/80">
            98.4% fulfillment success rate
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Active Response Stations</span>
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-mono">
            {onlineStations.length} <span className="text-xs font-normal text-neutral-500">/ {stations.length}</span>
          </div>
          <div className="text-[11px] text-blue-400/80">
            {onlineStations.length === stations.length ? '100% network operational' : `${stations.length - onlineStations.length} station(s) offline`}
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Total Network Revenue</span>
            <IndianRupee className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-mono">
            ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-amber-400/80">
            Fuel delivered + emergency delivery fees (INR)
          </div>
        </div>
      </div>

      {/* Active Request Live Radar Monitor */}
      {activeAlert && activeAlert.status !== 'completed' && activeAlert.status !== 'cancelled' && (
        <div className="bg-neutral-900 border border-rose-500/60 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              Live Emergency Distress Ticket #{activeAlert.id}
            </span>
            <span className="text-xs font-mono text-neutral-300">
              Triggered: {activeAlert.timestamp}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-neutral-950 rounded-xl border border-neutral-800 text-xs">
            <div>
              <span className="text-neutral-500 block">Stranded Customer:</span>
              <span className="font-bold text-white">{activeAlert.riderName}</span>
              <div className="text-neutral-400 font-mono">{activeAlert.riderPhone}</div>
            </div>
            <div>
              <span className="text-neutral-500 block">Vehicle & Fuel:</span>
              <span className="font-bold text-amber-400">{activeAlert.bikeModel}</span>
              <div className="text-neutral-400">{activeAlert.requestedFuelLiters}L of {activeAlert.fuelType}</div>
            </div>
            <div>
              <span className="text-neutral-500 block">Assigned Station:</span>
              <span className="font-bold text-white">{activeAlert.targetStationName || 'Station Apex'}</span>
              <div className="text-emerald-400">Driver: {activeAlert.assignedUnit?.driverName || 'Pending'}</div>
            </div>
            <div>
              <span className="text-neutral-500 block">Location:</span>
              <span className="text-neutral-300 truncate block">{activeAlert.location.address}</span>
              <div className="text-neutral-500 font-mono text-[10px]">
                {activeAlert.location.latitude.toFixed(4)}, {activeAlert.location.longitude.toFixed(4)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Provider Network & Station Management Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">Registered Petrol Stations & Dispatch Hubs</h3>
            <p className="text-xs text-neutral-400">
              Toggle provider online/offline availability to control automatic emergency dispatch routing
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={stationSearch}
              onChange={(e) => setStationSearch(e.target.value)}
              placeholder="Search station or brand..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-800 text-neutral-400 uppercase tracking-wider text-[10px]">
                <th className="pb-3 font-semibold">Station Name & Brand</th>
                <th className="pb-3 font-semibold">Hotline</th>
                <th className="pb-3 font-semibold">Response Fleet</th>
                <th className="pb-3 font-semibold">Cans Stock</th>
                <th className="pb-3 font-semibold">Completed</th>
                <th className="pb-3 font-semibold text-right">Status / Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80">
              {filteredStations.map((st) => {
                const isOnline = st.isOnline !== false;
                return (
                  <tr key={st.id} className="hover:bg-neutral-950/40 transition-colors">
                    <td className="py-3.5 pr-3">
                      <div className="font-bold text-white">{st.name}</div>
                      <div className="text-[11px] text-neutral-400">{st.address}</div>
                    </td>
                    <td className="py-3.5 pr-3 font-mono text-neutral-300">
                      {st.phone}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className="text-neutral-300 font-semibold">{st.dispatchUnits.length} Units</span>
                      <div className="text-[10px] text-neutral-500 truncate max-w-[140px]">
                        {st.dispatchUnits.map(u => u.driverName).join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 font-mono text-neutral-300">
                      2L:{st.availableCans['2L']} | 5L:{st.availableCans['5L']} | 10L:{st.availableCans['10L']}
                    </td>
                    <td className="py-3.5 pr-3 text-emerald-400 font-bold font-mono">
                      {st.totalRescuesCompleted || 120}+
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => onToggleStationOnline(st.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isOnline
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900/50'
                            : 'bg-neutral-800 text-neutral-400 border border-neutral-700 hover:bg-neutral-700'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-neutral-500'}`} />
                        <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
