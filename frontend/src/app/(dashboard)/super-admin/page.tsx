'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatsCard } from '@/components/shared/StatsCard';
import { MetricCard } from '@/components/shared/MetricCard';
import { TenantService, Tenant } from '@/services/TenantService';
import { AuditService, AuditLog } from '@/services/AuditService';
import { MonitoringService, SystemMetricNode } from '@/services/MonitoringService';
import {
  Building2,
  Users,
  Heart,
  Zap,
  ArrowRight,
  ShieldAlert,
  Clock,
  TrendingUp,
  Activity,
  Server,
} from 'lucide-react';
import Link from 'next/link';
import { sanitizeInput } from '@/utils/security';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

const tenantGrowthData = [
  { name: 'Jan', tenants: 120 },
  { name: 'Feb', tenants: 132 },
  { name: 'Mar', tenants: 145 },
  { name: 'Apr', tenants: 160 },
  { name: 'May', tenants: 180 },
  { name: 'Jun', tenants: 210 },
  { name: 'Jul', tenants: 250 },
];

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header skeleton */}
      <div className="space-y-2 pb-6 border-b border-border">
        <div className="h-9 w-72 bg-muted rounded-lg" />
        <div className="h-4 w-96 bg-muted/60 rounded" />
      </div>

      {/* Stats grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-36 bg-card border border-border rounded-2xl" />
        ))}
      </div>

      {/* Charts skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 h-80 bg-card border border-border rounded-2xl" />
        <div className="h-80 bg-card border border-border rounded-2xl" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 h-64 bg-card border border-border rounded-2xl" />
        <div className="h-64 bg-card border border-border rounded-2xl" />
      </div>
    </div>
  );
}

// Shared chart tooltip style
const tooltipStyle = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: '10px',
  fontSize: '12px',
  color: 'var(--foreground)',
  boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
};

const actionDotColor = (action: string) => {
  if (action.includes('SUSPENDED') || action.includes('FAILURE') || action.includes('DELETE')) return 'bg-red-500';
  if (action.includes('UPDATED') || action.includes('ROTATED') || action.includes('CHANGED')) return 'bg-amber-500';
  if (action.includes('CREATED') || action.includes('SUCCESS')) return 'bg-emerald-500';
  return 'bg-blue-500';
};

export default function SuperAdminDashboardPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [liveMetrics, setLiveMetrics] = useState<SystemMetricNode[]>([]);
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [tenantList, logs, stats] = await Promise.all([
          TenantService.getTenants(),
          AuditService.getLogs(),
          MonitoringService.getDashboardStats(),
        ]);

        setTenants(tenantList);
        setAuditLogs(logs.slice(0, 6));
        setDashboardStats(stats);
        if (stats?.metrics) {
          setLiveMetrics([stats.metrics]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const totalUsers = dashboardStats?.totalUsers ?? tenants.reduce((acc, t) => acc + (t.users || 0), 0);
  const formattedUsers = totalUsers >= 1000 ? `${(totalUsers / 1000).toFixed(1)}k` : String(totalUsers);
  const activeTenants = dashboardStats?.activeTenants ?? tenants.filter((t) => t.isActive).length;
  const livePoint = dashboardStats?.metrics;
  const growthChartData = (dashboardStats?.tenantGrowth || []).map((g: any) => ({ name: g.month, tenants: g.tenants }));

  if (isLoading) return <DashboardSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Super Admin Dashboard"
        description="Global platform overview — tenant health, infrastructure telemetry, and security events."
      />

      {/* ─── Section Header ────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <TrendingUp className="h-4 w-4 text-primary shrink-0" />
        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Platform Overview</h2>
        <div className="flex-1 h-px bg-border" />
        <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Live
        </span>
      </div>

      {/* ─── 1. Stats Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <StatsCard
          title="Total Workspaces"
          value={dashboardStats?.totalTenants ?? tenants.length}
          icon={Building2}
          trend={{ value: `${activeTenants} Active`, direction: 'up' }}
          chartData={growthChartData.map((g: any) => ({ value: g.tenants }))}
          color="#6366f1"
        />
        <StatsCard
          title="Platform Users"
          value={formattedUsers}
          icon={Users}
          trend={{ value: `${dashboardStats?.totalEmployees ?? 0} Employees`, direction: 'neutral' }}
          color="#10b981"
        />
        <StatsCard
          title="DB Latency"
          value={`${livePoint?.redisLatency ?? 1} ms`}
          icon={Heart}
          trend={{ value: 'PostgreSQL', direction: 'up' }}
          color="#14b8a6"
        />
        <StatsCard
          title="Audit Events"
          value={String(dashboardStats?.auditLogsCount ?? auditLogs.length)}
          icon={Zap}
          trend={{ value: 'Recorded', direction: 'neutral' }}
          color="#f59e0b"
        />
      </div>

      {/* ─── 2. Charts Row ──────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Activity className="h-4 w-4 text-primary shrink-0" />
        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Analytics & Telemetry</h2>
        <div className="flex-1 h-px bg-border" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Tenant Growth Bar Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col gap-5 shadow-xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:p-6 pb-0">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">Workspace Growth</h3>
              <p className="text-xs text-muted-foreground">Cumulative tenant onboarding over the past 7 months.</p>
            </div>
            <Link
              href="/tenants"
              className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold hover:underline underline-offset-2 shrink-0"
            >
              Manage tenants
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-64 sm:h-72 w-full px-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthChartData} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgba(99,102,241,0.06)' }} contentStyle={tooltipStyle} />
                <Bar dataKey="tenants" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Resource Telemetry */}
        <div className="bg-card border border-border rounded-2xl flex flex-col gap-4 shadow-xs p-5 sm:p-6">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-bold text-foreground tracking-tight">Resource Telemetry</h3>
            </div>
            <p className="text-xs text-muted-foreground">Live cluster allocation bounds.</p>
          </div>

          <div className="space-y-3 flex-1">
            <MetricCard
              title="Host CPU Utilization"
              value={`${livePoint?.cpu ?? 0}%`}
              progress={livePoint?.cpu ?? 0}
              limitLabel={`${livePoint?.cpuCores ?? 1} CPU Core(s)`}
              statusLabel={(livePoint?.cpu ?? 0) > 80 ? 'High' : 'Optimized'}
              statusType={(livePoint?.cpu ?? 0) > 80 ? 'warning' : 'success'}
            />
            <MetricCard
              title="System Memory (RAM)"
              value={`${livePoint?.ram ?? 0}%`}
              progress={livePoint?.ram ?? 0}
              limitLabel={`${livePoint?.usedMemoryGb ?? 0} GB / ${livePoint?.totalMemoryGb ?? 0} GB`}
              statusLabel={(livePoint?.ram ?? 0) > 85 ? 'Warning' : 'Normal'}
              statusType={(livePoint?.ram ?? 0) > 85 ? 'warning' : 'default'}
            />
            <MetricCard
              title="Active User Accounts"
              value={String(livePoint?.dbPool ?? totalUsers)}
              progress={Math.min(100, (livePoint?.dbPool ?? totalUsers) * 2)}
              limitLabel={`DB Ping: ${livePoint?.redisLatency ?? 1} ms`}
              statusLabel="Connected"
              statusType="success"
            />
          </div>
        </div>
      </div>

      {/* ─── 3. Live Cluster & Security ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Live CPU Load Area Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col gap-5 shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 pb-0 space-y-0.5">
            <h3 className="text-sm font-bold text-foreground tracking-tight">Live Cluster Load</h3>
            <p className="text-xs text-muted-foreground">Real-time CPU usage across regional clusters (last 12 min).</p>
          </div>

          <div className="h-52 sm:h-60 w-full px-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveMetrics} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ramGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="cpu" stroke="var(--primary)" strokeWidth={2.5} fillOpacity={1} fill="url(#cpuGradient)" name="CPU %" />
                <Area type="monotone" dataKey="ram" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#ramGradient)" name="RAM %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Security Audit Feed */}
        <div className="bg-card border border-border rounded-2xl flex flex-col shadow-xs overflow-hidden">
          <div className="flex items-center justify-between p-5 sm:p-6 pb-4 border-b border-border">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-500" />
                Security Feed
              </h3>
              <p className="text-xs text-muted-foreground">Recent platform audit events.</p>
            </div>
            <Link
              href="/audit"
              className="text-xs text-primary font-semibold hover:underline underline-offset-2 shrink-0"
            >
              View all →
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto">
            {auditLogs.length > 0 ? (
              <div className="divide-y divide-border">
                {auditLogs.map((log) => (
                  <div key={log.id} className="flex gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${actionDotColor(log.action)}`} />
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{sanitizeInput(log.action)}</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {sanitizeInput(log.user)} · {sanitizeInput(log.target)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-32 gap-2 text-center px-4">
                <ShieldAlert className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No recent security events.</p>
              </div>
            )}
          </div>

          {/* Quick stats footer */}
          <div className="border-t border-border p-4 grid grid-cols-2 gap-3">
            <div className="text-center">
              <p className="text-lg font-extrabold text-foreground">{activeTenants}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Active</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-extrabold text-foreground">{tenants.length - activeTenants}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Suspended</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
