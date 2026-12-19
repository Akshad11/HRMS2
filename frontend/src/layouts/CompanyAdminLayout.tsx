'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useThemeStore } from '@/stores/useThemeStore';
import { useSidebarStore } from '@/stores/useSidebarStore';
import { useUserStore } from '@/stores/useUserStore';
import { CompanyApiService, TenantBranding } from '@/services/CompanyApiService';
import {
  LayoutDashboard,
  Users,
  Building2,
  Clock,
  Calendar,
  CalendarDays,
  DollarSign,
  Briefcase,
  UserCheck,
  Target,
  Award,
  Mail,
  Package,
  FileText,
  HelpCircle,
  Megaphone,
  GitPullRequest,
  BarChart3,
  ShieldCheck,
  Database,
  Settings,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  Search,
  LogOut,
  ChevronDown,
  Building,
} from 'lucide-react';

interface NavGroup {
  group: string;
  items: {
    name: string;
    href: string;
    icon: React.ComponentType<any>;
    badge?: string;
  }[];
}

const companyNavGroups: NavGroup[] = [
  {
    group: 'Overview',
    items: [
      { name: 'Dashboard', href: '/company', icon: LayoutDashboard },
    ],
  },
  {
    group: 'Workforce & Org',
    items: [
      { name: 'Employee Directory', href: '/company/employees', icon: Users },
      { name: 'Organization Tree', href: '/company/organization', icon: Building2 },
      { name: 'Department Permissions', href: '/company/permissions', icon: ShieldCheck },
    ],
  },
  {
    group: 'Time & Attendance',
    items: [
      { name: 'Attendance Terminal Logs', href: '/company/attendance', icon: Clock },
      { name: 'Leave & Allocations', href: '/company/leave', icon: Calendar },
      { name: 'Holiday Calendar', href: '/company/holidays', icon: CalendarDays },
      { name: 'Shift Rosters', href: '/company/shifts', icon: CalendarDays },
    ],
  },
  {
    group: 'Payroll & Comp',
    items: [
      { name: 'Payroll & Payslip Run', href: '/company/payroll', icon: DollarSign },
    ],
  },
  {
    group: 'Talent & HR Ops',
    items: [
      { name: 'Recruitment', href: '/company/recruitment', icon: Briefcase },
      { name: 'Onboarding', href: '/company/onboarding', icon: UserCheck },
      { name: 'Performance & OKRs', href: '/company/performance', icon: Target },
      { name: 'Training & Skill', href: '/company/training', icon: Award },
      { name: 'Email Templates & Mailer', href: '/company/email-templates', icon: Mail },
    ],
  },
  {
    group: 'Assets & Docs',
    items: [
      { name: 'Asset Management', href: '/company/assets', icon: Package },
      { name: 'Document Vault', href: '/company/documents', icon: FileText },
    ],
  },
  {
    group: 'Communication & Help',
    items: [
      { name: 'Helpdesk Tickets', href: '/company/helpdesk', icon: HelpCircle },
      { name: 'Announcements', href: '/company/announcements', icon: Megaphone },
      { name: 'Approval Workflows', href: '/company/workflows', icon: GitPullRequest },
    ],
  },
  {
    group: 'Governance & Config',
    items: [
      { name: 'Reports & Analytics', href: '/company/reports', icon: BarChart3 },
      { name: 'Security Audit Logs', href: '/company/audit-logs', icon: ShieldCheck },
      { name: 'Backup & Restore', href: '/company/settings/backup', icon: Database },
      { name: 'Company Settings', href: '/company/settings', icon: Settings },
    ],
  },
];

export function CompanyAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const isCollapsed = useSidebarStore((state) => state.isCollapsed);
  const toggleCollapse = useSidebarStore((state) => state.toggleCollapse);
  const isMobileOpen = useSidebarStore((state) => state.isMobileOpen);
  const setMobileOpen = useSidebarStore((state) => state.setMobileOpen);
  const toggleMobileOpen = useSidebarStore((state) => state.toggleMobileOpen);
  const user = useUserStore((state) => state.user);
  const impersonationBackup = useUserStore((state) => state.impersonationBackup);
  const exitImpersonation = useUserStore((state) => state.exitImpersonation);
  const logout = useUserStore((state) => state.logout);

  const [branding, setBranding] = useState<TenantBranding>({ companyName: 'Acme Corporation' });
  const [openJobsCount, setOpenJobsCount] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Guard Company Admin portal against unauthenticated & Employee users
  useEffect(() => {
    if (!mounted) return;
    if (!user) {
      const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('rostryx-access-token');
      if (!hasToken) {
        router.replace('/login');
      }
      return;
    }
    const role = (user.role || '').toLowerCase();
    if (role !== 'admin' && role !== 'super_admin' && role !== 'tenant_admin' && role !== 'company_admin') {
      router.replace('/portal');
    }
  }, [mounted, user, router]);

  useEffect(() => {
    CompanyApiService.getTenantBranding().then(setBranding);
    CompanyApiService.getDashboardStats()
      .then((stats) => setOpenJobsCount(stats?.openJobs ?? 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isSearchOpen]);

  const allNavItems = companyNavGroups.flatMap((g) => g.items);
  const filteredNavItems = allNavItems.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLogout = () => {
    logout();
    router.push('/admin/login');
  };

  const handleSearchNavigate = (href: string) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    router.push(href);
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* ─── Desktop Sidebar ────────────────────────────────────────────── */}
      <aside
        className="hidden md:flex fixed top-0 bottom-0 left-0 z-40 bg-[#0F172A] text-slate-200 border-r border-slate-800 transition-all duration-300 flex-col shrink-0"
        style={{ width: isCollapsed ? '72px' : '260px' }}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-4 gap-3 border-b border-slate-800 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-md">
            {branding.companyName.charAt(0)}
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <span className="font-extrabold text-white text-sm block truncate">
                {branding.companyName}
              </span>
              <span className="text-[10px] text-indigo-400 font-mono block">Tenant Admin Portal</span>
            </div>
          )}
        </div>

        {/* Nav Items */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4 select-none">
          {companyNavGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              {!isCollapsed && (
                <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {group.group}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all min-h-[40px] ${
                      isActive
                        ? 'bg-indigo-600 text-white font-bold shadow-md'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                    }`}
                    title={isCollapsed ? item.name : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}
                    </div>
                    {!isCollapsed && (item.href === '/company/recruitment' && openJobsCount ? `${openJobsCount} Open` : item.badge) && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {item.href === '/company/recruitment' && openJobsCount ? `${openJobsCount} Open` : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Collapse Button */}
        <div className="p-3 border-t border-slate-800 shrink-0">
          <button
            onClick={toggleCollapse}
            className="w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 cursor-pointer"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* ─── Mobile Slide-over Drawer ─────────────────────────────────── */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex select-none">
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-4/5 max-w-xs bg-[#0F172A] text-slate-200 flex flex-col h-full z-10 shadow-2xl border-r border-slate-800">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
                  {branding.companyName.charAt(0)}
                </div>
                <span className="font-extrabold text-white text-sm truncate">{branding.companyName}</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="p-2 text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-4">
              {companyNavGroups.map((g) => (
                <div key={g.group} className="space-y-1">
                  <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">{g.group}</p>
                  {g.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                          isActive ? 'bg-indigo-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* ─── Main Content Canvas ───────────────────────────────────────── */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 w-full min-w-0 max-w-full overflow-x-hidden ${
          isCollapsed ? 'md:pl-[72px]' : 'md:pl-[260px]'
        }`}
      >
        {/* Impersonation Banner */}
        {impersonationBackup && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between text-xs font-bold text-amber-300">
            <span>
              Impersonating Tenant Admin ({impersonationBackup.tenantName}) as Main Seed Super Admin
            </span>
            <button
              onClick={() => {
                exitImpersonation();
                router.push('/tenants');
              }}
              className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold hover:bg-amber-400 cursor-pointer"
            >
              Exit Impersonation
            </button>
          </div>
        )}

        {/* Sticky Top Header */}
        <header className="sticky top-0 right-0 left-0 h-16 bg-card border-b border-border flex items-center justify-between px-4 sm:px-6 z-30 select-none shadow-xs shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleMobileOpen}
              className="md:hidden p-2 rounded-xl text-foreground hover:bg-muted border border-border flex items-center justify-center"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Quick Command Search */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 border border-border px-3.5 py-2.5 rounded-xl hover:bg-muted transition-colors w-64 text-left select-none cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>Search HR modules...</span>
              <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-card px-1.5 font-mono text-[10px] font-medium text-slate-400">
                <span>Ctrl</span>K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Active Tenant Badge */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
              <Building className="h-3.5 w-3.5" />
              <span>{branding.companyName}</span>
            </div>

            {/* Theme Toggle */}
            <button
              onClick={() => {
                const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
                setTheme(next);
              }}
              className="p-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground bg-card hover:bg-muted transition-all cursor-pointer flex items-center justify-center"
              title={`Theme: ${theme.toUpperCase()}`}
            >
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-indigo-400" />
              ) : theme === 'light' ? (
                <Sun className="h-4 w-4 text-amber-500" />
              ) : (
                <Monitor className="h-4 w-4 text-blue-400" />
              )}
            </button>

            {/* User Account Menu */}
            <div className="relative">
              <button
                onClick={() => setIsUserOpen(!isUserOpen)}
                className="flex items-center gap-2 p-1 rounded-full border border-border bg-card hover:bg-muted transition-colors cursor-pointer"
              >
                <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs">
                  {user?.name?.slice(0, 2) || 'AD'}
                </div>
              </button>

              {isUserOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsUserOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 bg-card border border-border shadow-2xl rounded-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2.5 border-b border-border select-text">
                      <p className="text-xs font-bold text-foreground truncate">{user?.name || 'Company Admin'}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{user?.email || 'admin@acme.com'}</p>
                      <span className="inline-flex mt-1.5 items-center rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-2 py-0.5 text-[9px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">
                        Company Admin
                      </span>
                    </div>

                    <Link
                      href="/company/settings"
                      onClick={() => setIsUserOpen(false)}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-muted flex items-center gap-2.5 text-foreground mt-1"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Company Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2.5 text-red-600 dark:text-red-400"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Canvas Body */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto space-y-8 min-w-0">
          {children}
        </main>

        {/* Footer */}
        <footer className="py-6 border-t border-border px-4 sm:px-8 text-center text-xs text-muted-foreground bg-card select-none">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© 2026 {branding.companyName} · Powered by Enterprise Multi-Tenant HRMS</p>
            <div className="flex items-center gap-4 font-medium">
              <span>Tenant Isolated Scope</span>
              <span>•</span>
              <Link href="/company/settings" className="hover:text-indigo-600 transition-colors">
                Branding & Settings
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Command Palette Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[15vh] px-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsSearchOpen(false)} />
          <div className="relative w-full max-w-xl bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 flex flex-col max-h-[400px]">
            <div className="p-4 border-b border-border flex items-center gap-3 bg-background">
              <Search className="h-5 w-5 text-muted-foreground shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search HR module or setting screen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent border-0 text-sm focus:outline-none text-foreground placeholder-slate-400"
              />
              <button onClick={() => setIsSearchOpen(false)} className="text-[10px] font-bold text-slate-400 uppercase">
                ESC
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredNavItems.length > 0 ? (
                filteredNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.name}
                      onClick={() => handleSearchNavigate(item.href)}
                      className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold text-foreground hover:bg-muted text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-slate-400" />
                        {item.name}
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">Navigate</span>
                    </button>
                  );
                })
              ) : (
                <p className="text-xs text-center text-muted-foreground py-8">No matching HR module found.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
