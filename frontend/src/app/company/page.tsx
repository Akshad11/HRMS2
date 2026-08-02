'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatsCard } from '@/components/shared/StatsCard';
import { CompanyApiService, CompanyStats, Employee, Announcement } from '@/services/CompanyApiService';
import {
  Users,
  Clock,
  Calendar,
  AlertCircle,
  Briefcase,
  GitPullRequest,
  Cake,
  Award,
  Plus,
  ArrowRight,
  TrendingUp,
  Megaphone,
  CheckCircle2,
} from 'lucide-react';
import Link from 'next/link';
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

const attendanceTrendData = [
  { day: 'Mon', present: 45, late: 2 },
  { day: 'Tue', present: 46, late: 1 },
  { day: 'Wed', present: 44, late: 3 },
  { day: 'Thu', present: 47, late: 1 },
  { day: 'Fri', present: 42, late: 4 },
];

const headcountGrowthData = [
  { month: 'Jan', count: 32 },
  { month: 'Feb', count: 35 },
  { month: 'Mar', count: 38 },
  { month: 'Apr', count: 42 },
  { month: 'May', count: 45 },
  { month: 'Jun', count: 48 },
];

export default function CompanyDashboardPage() {
  const [stats, setStats] = useState<CompanyStats>({
    totalEmployees: 48,
    presentToday: 42,
    lateToday: 3,
    onLeaveToday: 3,
    openJobs: 4,
    pendingApprovals: 5,
    attendanceRate: 88,
  });
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsData, ancData] = await Promise.all([
          CompanyApiService.getDashboardStats(),
          CompanyApiService.getAnnouncements(),
        ]);
        setStats(statsData);
        setAnnouncements(ancData);
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboard();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Company Operations Dashboard"
        description="Tenant-isolated workforce analytics, attendance telemetry, leave requests, and company announcements."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/company/employees"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-colors"
            >
              <Plus className="h-4 w-4" />
              Onboard Employee
            </Link>
          </div>
        }
      />

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard
          title="Total Workforce"
          value={stats.totalEmployees}
          icon={Users}
          trend={{ value: '+8% MoM', direction: 'up' }}
          color="#6366f1"
        />
        <StatsCard
          title="Present Today"
          value={stats.presentToday}
          icon={Clock}
          trend={{ value: `${stats.attendanceRate}% Rate`, direction: 'up' }}
          color="#10b981"
        />
        <StatsCard
          title="Late Arrivals"
          value={stats.lateToday}
          icon={AlertCircle}
          trend={{ value: 'Action req.', direction: 'down' }}
          color="#f59e0b"
        />
        <StatsCard
          title="On Leave Today"
          value={stats.onLeaveToday}
          icon={Calendar}
          trend={{ value: 'Approved', direction: 'neutral' }}
          color="#8b5cf6"
        />
        <StatsCard
          title="Open Postings"
          value={stats.openJobs}
          icon={Briefcase}
          trend={{ value: 'Active', direction: 'up' }}
          color="#06b6d4"
        />
        <StatsCard
          title="Pending Requests"
          value={stats.pendingApprovals}
          icon={GitPullRequest}
          trend={{ value: 'Approvals', direction: 'down' }}
          color="#ec4899"
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend Area Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground">Weekly Attendance Telemetry</h3>
              <p className="text-xs text-muted-foreground">Daily check-in stats & punctuality metric</p>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-lg border border-emerald-200 dark:border-emerald-800">
              96% Average Punctuality
            </span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrendData}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="present" stroke="#10b981" fillOpacity={1} fill="url(#colorPresent)" name="Present" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Headcount Growth Bar Chart */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Workforce Growth</h3>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={headcountGrowthData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Widgets Grid: Birthdays, Announcements, Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Announcements */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-foreground">Announcements</h3>
            </div>
            <Link href="/company/announcements" className="text-xs text-indigo-600 hover:underline font-semibold">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {announcements.length > 0 ? (
              announcements.map((anc) => (
                <div key={anc.id} className="p-3 bg-muted/40 rounded-xl border border-border space-y-1">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                    {anc.category}
                  </span>
                  <h4 className="text-xs font-bold text-foreground">{anc.title}</h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{anc.content}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground py-4 text-center">No announcements posted.</p>
            )}
          </div>
        </div>

        {/* Upcoming Birthdays & Anniversaries */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Cake className="h-4 w-4 text-pink-500" />
              <h3 className="text-sm font-bold text-foreground">Milestones & Birthdays</h3>
            </div>
            <span className="text-xs text-muted-foreground">This Week</span>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-xl border border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold text-xs">
                  SJ
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">Sarah Jenkins</p>
                  <p className="text-[10px] text-muted-foreground">Birthday · July 28</p>
                </div>
              </div>
              <Cake className="h-4 w-4 text-pink-500" />
            </div>

            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-xl border border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center font-bold text-xs">
                  AR
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">Alex Rivera</p>
                  <p className="text-[10px] text-muted-foreground">2-Year Anniversary · July 30</p>
                </div>
              </div>
              <Award className="h-4 w-4 text-amber-500" />
            </div>
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <GitPullRequest className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-foreground">Pending Approvals</h3>
            </div>
            <Link href="/company/leave" className="text-xs text-indigo-600 hover:underline font-semibold">
              Manage →
            </Link>
          </div>
          <div className="space-y-3">
            <div className="p-3 bg-muted/40 rounded-xl border border-border space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-foreground">Alex Rivera</span>
                <span className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 font-bold px-2 py-0.5 rounded">
                  Leave Request
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">2 Days · Casual Leave (July 28 - July 29)</p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Link href="/company/leave" className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-lg">
                  Review & Approve
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
