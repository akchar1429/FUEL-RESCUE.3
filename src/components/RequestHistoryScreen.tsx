import React, { useState } from 'react';
import { 
  RequestHistoryItem, 
  FuelType 
} from '../types';
import { 
  History, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  Receipt, 
  Fuel, 
  MapPin, 
  Calendar, 
  Clock, 
  CreditCard, 
  X, 
  Star,
  ChevronRight
} from 'lucide-react';

interface RequestHistoryScreenProps {
  history: RequestHistoryItem[];
  onClearHistory?: () => void;
}

export const RequestHistoryScreen: React.FC<RequestHistoryScreenProps> = ({
  history,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [selectedItem, setSelectedItem] = useState<RequestHistoryItem | null>(null);

  const filteredHistory = history.filter((item) => {
    const matchesSearch =
      item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.stationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vehicle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.locationAddress.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Emergency Rescue Request History</h2>
              <p className="text-xs text-neutral-400">
                Verified records of fuel deliveries, station dispatches, and emergency receipts
              </p>
            </div>
          </div>
          <div className="text-xs text-neutral-400 font-mono self-start sm:self-auto bg-neutral-950 px-3 py-1.5 rounded-lg border border-neutral-800">
            Total Rescues: <span className="text-white font-bold">{history.length}</span>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-5 pt-4 border-t border-neutral-800/80 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Request ID, Station, Location or Vehicle..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-neutral-950 p-1 rounded-xl border border-neutral-800">
            {(['all', 'completed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* History Items List */}
      {filteredHistory.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center space-y-3">
          <Receipt className="w-10 h-10 text-neutral-600 mx-auto" />
          <h4 className="text-base font-bold text-neutral-300">No Rescue Records Found</h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            {searchQuery ? 'Try adjusting your search criteria or filter.' : 'When you complete or cancel an emergency fuel request, your receipt will be securely logged here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((item) => {
            const isCompleted = item.status === 'completed';
            return (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 sm:p-5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isCompleted ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">{item.id}</span>
                      <span className="text-[11px] text-neutral-400">• {item.date} at {item.time}</span>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        isCompleted ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {item.status}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
                      {item.vehicle} ({item.licensePlate})
                    </h4>

                    <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-2">
                      <span className="text-amber-400 font-semibold">{item.liters}L of {item.fuelType}</span>
                      <span>•</span>
                      <span className="truncate max-w-xs">{item.stationName}</span>
                    </div>

                    <p className="text-[11px] text-neutral-500 truncate max-w-md">
                      {item.locationAddress}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-3 sm:pt-0 border-neutral-800/80">
                  <span className="text-base font-mono font-bold text-white">
                    ₹{item.totalAmount.toFixed(2)}
                  </span>
                  <span className="text-[11px] text-neutral-400 capitalize">
                    {item.paymentMethod.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs text-amber-400 flex items-center gap-1 mt-1 group-hover:translate-x-0.5 transition-transform">
                    <span>View Receipt</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Receipt Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl space-y-4">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-800 bg-neutral-950">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Official Rescue Receipt</h3>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1">
                <div className="flex justify-between text-neutral-400">
                  <span>Receipt ID:</span>
                  <span className="font-mono text-white font-bold">{selectedItem.id}</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Timestamp:</span>
                  <span className="text-white">{selectedItem.date}, {selectedItem.time}</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Status:</span>
                  <span className="text-emerald-400 font-bold uppercase">{selectedItem.status}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                  <span className="text-neutral-400">Vehicle:</span>
                  <span className="text-white font-semibold">{selectedItem.vehicle} ({selectedItem.licensePlate})</span>
                </div>
                <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                  <span className="text-neutral-400">Delivered Fuel:</span>
                  <span className="text-amber-400 font-bold">{selectedItem.liters} Liters of {selectedItem.fuelType}</span>
                </div>
                <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                  <span className="text-neutral-400">Service Provider:</span>
                  <span className="text-white">{selectedItem.stationName}</span>
                </div>
                {selectedItem.driverName && (
                  <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                    <span className="text-neutral-400">Field Driver:</span>
                    <span className="text-white">{selectedItem.driverName}</span>
                  </div>
                )}
                <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                  <span className="text-neutral-400">Location:</span>
                  <span className="text-white font-mono text-[11px] truncate max-w-[200px]">{selectedItem.locationAddress}</span>
                </div>
              </div>

              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1">
                <div className="flex justify-between font-bold text-white text-sm">
                  <span>Total Paid:</span>
                  <span className="text-amber-400 font-mono">₹{selectedItem.totalAmount.toFixed(2)}</span>
                </div>
                <div className="text-[11px] text-neutral-400">
                  Method: <span className="capitalize text-neutral-200">{selectedItem.paymentMethod.replace(/_/g, ' ')}</span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-800 bg-neutral-950 flex justify-end">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
