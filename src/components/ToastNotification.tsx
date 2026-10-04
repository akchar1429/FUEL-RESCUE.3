import React from 'react';
import { CheckCircle2, AlertTriangle, Truck, Info, X } from 'lucide-react';
import { NotificationItem } from '../types';

interface ToastContainerProps {
  notifications: NotificationItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  notifications,
  onDismiss,
}) => {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {notifications.slice(0, 4).map((item) => {
        let Icon = Info;
        let borderClass = 'border-blue-500/40 bg-neutral-900/95 text-blue-200';
        let iconColor = 'text-blue-400';

        if (item.type === 'emergency') {
          Icon = AlertTriangle;
          borderClass = 'border-rose-500/50 bg-neutral-900/95 text-rose-200 shadow-rose-950/40';
          iconColor = 'text-rose-400';
        } else if (item.type === 'dispatch') {
          Icon = Truck;
          borderClass = 'border-amber-500/50 bg-neutral-900/95 text-amber-200 shadow-amber-950/40';
          iconColor = 'text-amber-400';
        } else if (item.type === 'success') {
          Icon = CheckCircle2;
          borderClass = 'border-emerald-500/50 bg-neutral-900/95 text-emerald-200 shadow-emerald-950/40';
          iconColor = 'text-emerald-400';
        }

        return (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur transition-all animate-slide-in ${borderClass}`}
          >
            <div className="shrink-0 mt-0.5">
              <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-white tracking-tight">{item.title}</h4>
              <p className="text-xs text-neutral-300 mt-0.5 line-clamp-2 leading-relaxed">{item.message}</p>
              <span className="text-[10px] text-neutral-500 mt-1 block">{item.timestamp}</span>
            </div>
            <button
              onClick={() => onDismiss(item.id)}
              className="shrink-0 p-1 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
