import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface MetricCardProps {
  title: string;
  value: string | number;
  progress: number; // 0 to 100
  limitLabel?: string;
  statusLabel?: string;
  statusType?: 'success' | 'warning' | 'error' | 'default';
  details?: { label: string; value: string }[];
}

export function MetricCard({
  title,
  value,
  progress,
  limitLabel,
  statusLabel,
  statusType = 'default',
  details,
}: MetricCardProps) {
  const barColor =
    statusType === 'success'
      ? 'bg-emerald-500'
      : statusType === 'warning'
      ? 'bg-amber-500'
      : statusType === 'error'
      ? 'bg-red-500'
      : 'bg-primary';

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{title}</CardTitle>
          {statusLabel && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                statusType === 'success'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400'
                  : statusType === 'warning'
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                  : statusType === 'error'
                  ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {statusLabel}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-2xl font-extrabold text-foreground tracking-tight">{value}</span>
            {limitLabel && <span className="text-xs text-muted-foreground">{limitLabel}</span>}
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>

        {details && details.length > 0 && (
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border text-xs">
            {details.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <span className="text-muted-foreground block">{item.label}</span>
                <span className="font-semibold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
