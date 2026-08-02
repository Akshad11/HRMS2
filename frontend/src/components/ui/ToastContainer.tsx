'use client';

import React from 'react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export function ToastContainer() {
  const toasts = useNotificationStore((state) => state.toasts);
  const removeToast = useNotificationStore((state) => state.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none select-none">
      {toasts.map((toast) => {
        let Icon = Info;
        let colorClasses = 'bg-blue-950/90 border-blue-800/80 text-blue-200';
        let iconColor = 'text-blue-400';

        if (toast.type === 'success') {
          Icon = CheckCircle2;
          colorClasses = 'bg-emerald-950/90 border-emerald-800/80 text-emerald-200';
          iconColor = 'text-emerald-400';
        } else if (toast.type === 'error') {
          Icon = AlertTriangle;
          colorClasses = 'bg-red-950/90 border-red-800/80 text-red-200';
          iconColor = 'text-red-400';
        } else if (toast.type === 'warning') {
          Icon = AlertCircle;
          colorClasses = 'bg-amber-950/90 border-amber-800/80 text-amber-200';
          iconColor = 'text-amber-400';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto border backdrop-blur-md p-4 rounded-xl shadow-2xl flex items-start justify-between gap-3 animate-in slide-in-from-bottom-2 fade-in duration-200 ${colorClasses}`}
            role="alert"
          >
            <div className="flex items-start gap-3">
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold tracking-wide">{toast.title}</h4>
                {toast.message && (
                  <p className="text-[11px] opacity-90 leading-relaxed">{toast.message}</p>
                )}
              </div>
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-lg hover:bg-white/10 opacity-70 hover:opacity-100 transition-opacity min-h-[32px] min-w-[32px] flex items-center justify-center cursor-pointer"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
