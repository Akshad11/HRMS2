'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { MonitoringService, SystemMetricNode, ServiceHealthStatus } from '@/services/MonitoringService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Cpu, Database, RefreshCw, Layers } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function MonitoringPage() {
  const [metrics, setMetrics] = useState<SystemMetricNode[]>([]);
  const [healthStatus, setHealthStatus] = useState<ServiceHealthStatus[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadMonitoringData = async () => {
    setIsRefreshing(true);
    const services = await MonitoringService.getServiceHealth();
    setHealthStatus(services);
    
    try {
      const point = await MonitoringService.getLiveMetricPoint();
      setMetrics((prev) => {
        if (prev.length === 0) {
          const prefill = [];
          for (let i = 9; i > 0; i--) {
            const t = new Date(Date.now() - i * 60000);
            const time = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
            prefill.push({
              time,
              cpu: Math.max(5, point.cpu + Math.floor(Math.random() * 10) - 5),
              ram: Math.max(5, point.ram + Math.floor(Math.random() * 4) - 2),
              dbPool: Math.max(1, point.dbPool + Math.floor(Math.random() * 2) - 1),
              redisLatency: Math.max(1, point.redisLatency),
            });
          }
          return [...prefill, point];
        }
        return [...prev.slice(-14), point];
      });
    } catch (err) {
      console.error(err);
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    loadMonitoringData();
    const interval = setInterval(async () => {
      try {
        const point = await MonitoringService.getLiveMetricPoint();
        setMetrics((prev) => [...prev.slice(-14), point]);
      } catch (err) {
        console.error(err);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    if (status === 'Healthy') return 'success';
    if (status === 'Warning') return 'warning';
    return 'destructive';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Infrastructure Monitoring"
        description="Live diagnostics, database connection pools, cache performance indices, and server network health."
        actions={
          <button
            onClick={loadMonitoringData}
            disabled={isRefreshing}
            className="flex items-center gap-1 text-xs text-primary font-bold hover:underline select-none cursor-pointer"
          >
            <RefreshCw className={`h-4.5 w-4.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Diagnostics
          </button>
        }
      />

      {/* Health statuses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Service health cards */}
        <Card className="border-border bg-card p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Microservice Status checks</h3>
            <p className="text-xs text-muted-foreground">Gateway instances, database clusters, and queues.</p>
          </div>
          <div className="space-y-3.5 text-xs">
            {healthStatus.map((service, idx) => (
              <div key={idx} className="flex justify-between items-center py-2 border-b border-border last:border-b-0 last:pb-0">
                <div>
                  <span className="font-bold block">{service.service}</span>
                  <span className="text-[10px] text-muted-foreground">Uptime SLA: {service.uptime} • Latency: {service.latency}</span>
                </div>
                <Badge variant={getStatusColor(service.status)}>{service.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Stats metrics list */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Card className="border-border bg-card p-6 flex flex-col justify-between shadow-sm">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Average CPU Load</span>
              <Cpu className="h-5 w-5 text-slate-400" />
            </div>
            <div className="mt-4">
              <span className="text-4xl font-extrabold text-foreground tracking-tight">
                {metrics.length > 0 ? `${metrics[metrics.length - 1].cpu}%` : '...'}
              </span>
              <p className="text-xs text-muted-foreground mt-1">Bound to 8 Core Instance</p>
            </div>
          </Card>

          <Card className="border-border bg-card p-6 flex flex-col justify-between shadow-sm">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">RAM Allocation</span>
              <Layers className="h-5 w-5 text-slate-400" />
            </div>
            <div className="mt-4">
              <span className="text-4xl font-extrabold text-foreground tracking-tight">
                {metrics.length > 0 ? `${metrics[metrics.length - 1].ram}%` : '...'}
              </span>
              <p className="text-xs text-muted-foreground mt-1">11.8 GB / 16 GB Occupied</p>
            </div>
          </Card>
        </div>

      </div>

      {/* Metrics Graphs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* DB connections pool */}
        <div className="bg-card border border-border p-6 rounded-xl flex flex-col gap-4 shadow-sm">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Database Connection Pool</h3>
            <p className="text-xs text-muted-foreground">Active queries connections bound to RDS cluster.</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <defs>
                  <linearGradient id="colorDb" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-200 dark:stroke-slate-800" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="dbPool" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorDb)" name="Connections count" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Redis latency */}
        <div className="bg-card border border-border p-6 rounded-xl flex flex-col gap-4 shadow-sm">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Redis Cache Latency</h3>
            <p className="text-xs text-muted-foreground">Response latency times of cache indexes queries.</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <defs>
                  <linearGradient id="colorRedis" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-200 dark:stroke-slate-800" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="redisLatency" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorRedis)" name="Latency (ms)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
}
