'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useUserStore } from '@/stores/useUserStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { usePermissions } from '@/hooks/usePermissions';
import { checkPermission, checkAnyPermission } from '@/lib/permissions';
import {
  LayoutDashboard,
  Link2,
  User,
  Clock,
  Calendar,
  FileText,
  FolderLock,
  Settings2,
  DollarSign,
  Package,
  HelpCircle,
  CheckSquare,
  Bell,
  CalendarDays,
  GraduationCap,
  Target,
  Mail,
  Network,
  CheckCircle2,
  Users,
  ShieldAlert,
  HardDrive,
  LogOut,
  Moon,
  Sun,
  Monitor,
  Menu,
  X,
  Search,
  Sparkles,
  Timer,
  ChevronDown,
  ChevronRight,
  Scale,
  Award,
  ShieldCheck,
  Laptop,
  Key,
  Building2,
  ListTodo,
  AlertCircle,
  Globe,
  Lock,
} from 'lucide-react';

export interface PortalChildItem {
  name: string;
  href: string;
  icon?: React.ComponentType<any>;
}

export interface PortalNavItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  permission?: string;
  anyPermission?: string[];
  badge?: string;
  children?: PortalChildItem[];
}

export interface PortalNavGroup {
  group: string;
  items: PortalNavItem[];
}

const rawPortalNavGroups: PortalNavGroup[] = [
  {
    group: 'Overview',
    items: [
      { name: 'My Dashboard', href: '/portal', icon: LayoutDashboard },
      { name: 'Notifications', href: '/portal/notifications', icon: Bell, badge: 'New' },
    ],
  },
  {
    group: 'Departmental Hubs',
    items: [
      {
        name: 'HR Operations',
        href: '/portal/hr',
        icon: Users,
        anyPermission: ['hr.manage', 'attendance.view_all'],
        children: [
          { name: 'Employee Management', href: '/portal/hr/employees', icon: Users },
          { name: 'Departments & Permissions', href: '/portal/hr/permissions', icon: Building2 },
          { name: 'Onboarding & Recruitment', href: '/portal/hr/onboarding', icon: Target },
          { name: 'Email Templates & Mailer', href: '/portal/hr/email-templates', icon: Mail },
          { name: 'Checklists & Requirements', href: '/portal/hr/checklists', icon: ListTodo },
          { name: 'Time & Attendance', href: '/portal/hr/attendance', icon: Clock },
          { name: 'Leave & Quotas', href: '/portal/hr/leave', icon: Calendar },
          { name: 'BGV Link Builder', href: '/portal/hr/bgv', icon: Link2 },
        ],
      },
      {
        name: 'Legal & Compliance',
        href: '/portal/legal',
        icon: ShieldAlert,
        anyPermission: ['legal.contracts', 'legal.manage'],
        children: [
          { name: 'Legal Overview', href: '/portal/legal', icon: ShieldAlert },
          { name: 'Workflows & Compliance', href: '/portal/legal/workflows', icon: FileText },
          { name: 'Enterprise Document Vault', href: '/portal/legal/vault', icon: FolderLock },
          { name: 'Contract Template Builder', href: '/portal/legal/builder', icon: Settings2 },
        ],
      },
      {
        name: 'IT Infrastructure',
        href: '/portal/it',
        icon: HardDrive,
        anyPermission: ['it.manage', 'asset.assign'],
        children: [
          { name: 'Assets & Depreciation', href: '/portal/it/assets', icon: Laptop },
          { name: 'Identity & SSO / SCIM', href: '/portal/it/identity', icon: Globe },
          { name: 'Helpdesk SLA Queue', href: '/portal/it/helpdesk', icon: Timer },
          { name: 'Software & Key Vault', href: '/portal/it/software', icon: Lock },
        ],
      },
    ],
  },
  {
    group: 'Self Service',
    items: [
      { name: 'My Profile', href: '/portal/profile', icon: User },
      { name: 'Attendance & Clock', href: '/portal/attendance', icon: Clock, permission: 'attendance.view' },
      { name: 'Leave & Quota', href: '/portal/leave', icon: Calendar, permission: 'leave.view' },
      { name: 'Timesheets', href: '/portal/timesheet', icon: Timer, permission: 'timesheet.view' },
      { name: 'Document Vault', href: '/portal/documents', icon: FileText, permission: 'documents.view' },
      { name: 'Payroll & Payslips', href: '/portal/payroll', icon: DollarSign, permission: 'payroll.view' },
      { name: 'Assigned Assets', href: '/portal/assets', icon: Package, permission: 'asset.view' },
      { name: 'Helpdesk Tickets', href: '/portal/helpdesk', icon: HelpCircle, permission: 'helpdesk.view' },
    ],
  },
  {
    group: 'Growth & Tasks',
    items: [
      { name: 'My Tasks', href: '/portal/tasks', icon: CheckSquare, permission: 'tasks.view' },
      { name: 'Performance & OKRs', href: '/portal/performance', icon: Target, permission: 'performance.view' },
      { name: 'Training & LMS', href: '/portal/training', icon: GraduationCap, permission: 'training.view' },
    ],
  },
  {
    group: 'Collaboration',
    items: [
      { name: 'Team Calendar', href: '/portal/calendar', icon: CalendarDays },
      { name: 'Org Directory Tree', href: '/portal/organization', icon: Network, permission: 'organization.view' },
    ],
  },
  {
    group: 'Manager & Approvals',
    items: [
      {
        name: 'Subordinates Team',
        href: '/portal/subordinates',
        icon: Users,
        anyPermission: ['subordinates.view', 'subordinates.clockins', 'subordinates.timesheet', 'subordinates.leave', 'scope.team', 'leave.view_team', 'attendance.view_team'],
        badge: 'Manager',
        children: [
          { name: 'Subordinates List', href: '/portal/subordinates?tab=team', icon: Users },
          { name: 'Subordinates Clock-ins', href: '/portal/subordinates?tab=clockins', icon: Clock },
          { name: 'Subordinates Timesheets', href: '/portal/subordinates?tab=timesheet', icon: Timer },
          { name: 'Subordinates Leaves', href: '/portal/subordinates?tab=leave', icon: Calendar },
        ],
      },
      {
        name: 'Approvals Hub',
        href: '/portal/approvals',
        icon: CheckCircle2,
        anyPermission: ['approvals.view', 'leave.approve', 'attendance.approve', 'timesheet.approve'],
        badge: 'Action',
      },
    ],
  },
];

function EmployeePortalLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, logout } = useUserStore();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const { permissions } = usePermissions();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [expandedTrees, setExpandedTrees] = useState<Record<string, boolean>>({
    'HR Operations': true,
    'Legal & Compliance': true,
    'IT Infrastructure': true,
    'Subordinates Team': true,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname, searchParams]);

  const currentTab = searchParams.get('tab');
  const fullPath = pathname + (currentTab ? `?tab=${currentTab}` : '');

  const toggleTree = (name: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedTrees((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const filteredNavGroups = rawPortalNavGroups
    .map((group) => {
      const validItems = group.items.filter((item) => {
        if (item.permission) {
          return checkPermission(permissions, item.permission);
        }
        if (item.anyPermission) {
          return checkAnyPermission(permissions, item.anyPermission);
        }
        return true;
      });
      return { ...group, items: validItems };
    })
    .filter((group) => group.items.length > 0);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* ─── Desktop Sidebar ────────────────────────────────────────────── */}
      <aside className="hidden md:flex w-64 flex-col fixed top-0 bottom-0 left-0 z-40 bg-slate-900 border-r border-slate-800">
        {/* Header */}
        <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-800 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-white text-sm tracking-tight">Employee Portal</h2>
            <span className="text-[10px] text-indigo-400 font-mono block">Permission Driven</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {filteredNavGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                {group.group}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isGroupActive = pathname === item.href || (item.children && pathname.startsWith(item.href));
                const isExpanded = !!expandedTrees[item.name];
                const hasChildren = item.children && item.children.length > 0;

                return (
                  <div key={item.name} className="space-y-1">
                    {/* Main Nav Link */}
                    <div
                      className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        isGroupActive
                          ? 'bg-indigo-600/90 text-white font-bold shadow-md shadow-indigo-600/20'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                      }`}
                    >
                      <Link href={item.href} className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </Link>

                      <div className="flex items-center gap-1">
                        {item.badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            {item.badge}
                          </span>
                        )}
                        {hasChildren && (
                          <button
                            onClick={(e) => toggleTree(item.name, e)}
                            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700/50 transition-colors"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Tree Children Sub-Menu */}
                    {hasChildren && isExpanded && (
                      <div className="ml-4 border-l-2 border-slate-800/80 pl-2.5 space-y-1 pt-0.5 pb-1">
                        {item.children!.map((child) => {
                          const ChildIcon = child.icon || Sparkles;
                          const isChildSelected =
                            pathname === child.href ||
                            (pathname.startsWith(child.href) && child.href !== '/portal/hr');

                          return (
                            <Link
                              key={child.name}
                              href={child.href}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-colors ${
                                isChildSelected
                                  ? 'bg-indigo-600/30 text-indigo-300 font-bold border-l-2 border-indigo-500 pl-2 -ml-3'
                                  : 'text-slate-400 hover:text-indigo-300 hover:bg-indigo-950/40'
                              }`}
                            >
                              <ChildIcon className={`h-3.5 w-3.5 ${isChildSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                              <span className="truncate">{child.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-slate-800 shrink-0">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                {user?.name?.slice(0, 2) || 'EM'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{user?.name || 'Employee'}</p>
                <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── Mobile Top Header ────────────────────────────────────────── */}
      <div className="md:hidden h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-3 sm:px-4 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => setIsMobileOpen(true)} 
            className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Open Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-extrabold text-white text-sm">Employee Portal</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs ring-2 ring-indigo-500/30 shrink-0">
            {user?.name?.slice(0, 2) || 'EM'}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-slate-300 hover:text-red-400 rounded-lg hover:bg-red-500/10 border border-slate-800 hover:border-red-500/20 text-xs font-bold transition-all cursor-pointer"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="h-4 w-4 text-red-400 shrink-0" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* ─── Mobile Drawer ────────────────────────────────────────────── */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsMobileOpen(false)} />
          <div className="relative w-4/5 max-w-xs bg-slate-900 flex flex-col h-full z-10 border-r border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="font-extrabold text-white text-sm">Employee Portal</span>
              </div>
              <button 
                onClick={() => setIsMobileOpen(false)} 
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                aria-label="Close Menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto space-y-4 pr-1">
              {filteredNavGroups.map((g) => (
                <div key={g.group} className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{g.group}</p>
                  {g.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.name} className="space-y-1">
                        <Link
                          href={item.href}
                          onClick={() => setIsMobileOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
                        >
                          <Icon className="h-4 w-4" />
                          <span>{item.name}</span>
                        </Link>
                        {item.children && (
                          <div className="ml-5 border-l border-slate-800 pl-2 space-y-1">
                            {item.children.map((c) => (
                              <Link
                                key={c.name}
                                href={c.href}
                                onClick={() => setIsMobileOpen(false)}
                                className="block px-2 py-1 text-[11px] text-slate-400 hover:text-white transition-colors"
                              >
                                {c.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Mobile Drawer User Card & Logout Option */}
            <div className="pt-3 border-t border-slate-800 shrink-0 space-y-2">
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
                <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                  {user?.name?.slice(0, 2) || 'EM'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{user?.name || 'Employee'}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsMobileOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Main Content Canvas ───────────────────────────────────────── */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen min-w-0 max-w-full overflow-x-hidden">
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto space-y-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}

export function EmployeePortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-slate-400 p-8 text-xs font-mono">Loading Portal Layout...</div>}>
      <EmployeePortalLayoutContent>{children}</EmployeePortalLayoutContent>
    </Suspense>
  );
}
