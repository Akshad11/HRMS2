import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowUpRight, ArrowDownRight, LucideIcon } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: LucideIcon;
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
  };
  chartData?: { value: number }[];
  color?: string;
}

export function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  chartData,
  color = '#6366f1',
}: StatsCardProps) {
  const isUp = trend?.direction === 'up';
  const isDown = trend?.direction === 'down';

  return (
    <Card className="group overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border-border bg-card relative">
      {/* Top Gradient Accent Line */}
      <div
        className="absolute top-0 left-0 right-0 h-1 opacity-80 group-hover:opacity-100 transition-opacity"
        style={{ backgroundColor: color }}
      />
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {title}
          </p>
          {Icon && (
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-muted-foreground border border-border group-hover:text-foreground transition-colors">
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            {value}
          </span>
          {trend && (
            <span
              className={`inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                isUp
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : isDown
                  ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              {isUp && <ArrowUpRight className="mr-0.5 h-3 w-3 shrink-0" />}
              {isDown && <ArrowDownRight className="mr-0.5 h-3 w-3 shrink-0" />}
              {trend.value}
            </span>
          )}
        </div>

        {description && (
          <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>
        )}

        {chartData && chartData.length > 0 && (
          <div className="h-10 mt-4 -mx-6 -mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id={`grad-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill={`url(#grad-${title.replace(/\s+/g, '')})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
