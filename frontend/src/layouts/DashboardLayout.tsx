'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useSidebarStore } from '@/stores/useSidebarStore';
import { useUserStore } from '@/stores/useUserStore';
import { TenantService, Tenant } from '@/services/TenantService';
import { AuditService } from '@/services/AuditService';
import {
  LayoutDashboard,
  Building2,
  Shield,
  Key,
  Users,
  Database,
  FileText,
  Activity,
  Lock,
  Bell,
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
  Layers,
  Flag,
  CloudLightning,
  Archive,
  BookOpen,
} from 'lucide-react';

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  permission?: string;
}

const navItems: SidebarItem[] = [
  { name: 'Dashboard', href: '/super-admin', icon: LayoutDashboard },
  { name: 'Tenants', href: '/tenants', icon: Building2, permission: 'tenant.view' },
  { name: 'Roles', href: '/roles', icon: Shield, permission: 'role.manage' },
  { name: 'Permissions', href: '/permissions', icon: Key, permission: 'role.manage' },
  { name: 'Users', href: '/users', icon: Users, permission: 'user.manage' },
  { name: 'Licenses', href: '/licenses', icon: Layers, permission: 'license.manage' },
  { name: 'Encryption Center', href: '/encryption', icon: Lock, permission: 'settings.update' },
  { name: 'Storage Config', href: '/storage', icon: Database, permission: 'settings.update' },
  { name: 'Audit Logs', href: '/audit', icon: FileText, permission: 'audit.export' },
  { name: 'Monitoring', href: '/monitoring', icon: Activity, permission: 'monitoring.read' },
  { name: 'Security Center', href: '/security', icon: Lock, permission: 'settings.update' },
  { name: 'Notifications', href: '/notifications', icon: Bell, permission: 'settings.update' },
  { name: 'API Keys', href: '/api-keys', icon: CloudLightning, permission: 'settings.update' },
  { name: 'Feature Flags', href: '/feature-flags', icon: Flag, permission: 'settings.update' },
  { name: 'System Backups', href: '/backups', icon: Archive, permission: 'settings.update' },
  { name: 'Global Reports', href: '/reports', icon: BookOpen, permission: 'audit.export' },
  { name: 'Platform Settings', href: '/settings', icon: Settings, permission: 'settings.update' },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const settings = useSettingsStore((state) => state.settings);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const isCollapsed = useSidebarStore((state) => state.isCollapsed);
  const toggleCollapse = useSidebarStore((state) => state.toggleCollapse);
  const isMobileOpen = useSidebarStore((state) => state.isMobileOpen);
  const setMobileOpen = useSidebarStore((state) => state.setMobileOpen);
  const toggleMobileOpen = useSidebarStore((state) => state.toggleMobileOpen);
  const user = useUserStore((state) => state.user);
  const logout = useUserStore((state) => state.logout);

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('all');
  const [isTenantOpen, setIsTenantOpen] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Guard Super Admin dashboard against unauthenticated & non-super_admin users
  useEffect(() => {
    if (!mounted) return;
    if (!user) {
      const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('rostryx-access-token');
      if (!hasToken) {
        router.replace('/super-login');
      }
      return;
    }
    const role = (user.role || '').toLowerCase();
    if (role !== 'super_admin') {
      if (role === 'admin' || role === 'tenant_admin' || role === 'company_admin') {
        router.replace('/company');
      } else {
        router.replace('/portal');
      }
    }
  }, [mounted, user, router]);

  // Load tenants for selector
  useEffect(() => {
    TenantService.getTenants().then(setTenants);
  }, []);

  // Close mobile drawer on route changes & log Super Admin navigation
  useEffect(() => {
    setMobileOpen(false);
    if (user && (user.role || '').toLowerCase() === 'super_admin' && pathname) {
      AuditService.logEvent({
        action: 'SUPER_ADMIN_TAB_VIEW',
        resource: pathname,
        target: pathname,
      });
    }
  }, [pathname, setMobileOpen, user]);

  // Keyboard shortcut Ctrl+K / Cmd+K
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

  const allowedNavItems = navItems.filter((item) => {
    if (!item.permission) return true;
    if (!user) return false;
    if (user.isRootSeed) return true;
    const userPerms = (user as any).permissions || [];
    return userPerms.includes(item.permission);
  });

  const filteredNavItems = allowedNavItems.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLogout = () => {
    logout();
    router.push('/super-login');
  };

  const handleSearchNavigate = (href: string) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    router.push(href);
  };

  return (
    <div className="flex min-h-screen bg-background">
      
      {/* ─── Desktop Sidebar (Hidden on mobile) ────────────────────────── */}
      <aside
        className="hidden md:flex fixed top-0 bottom-0 left-0 z-40 bg-[#0F172A] text-slate-200 border-r border-slate-800 transition-all duration-300 flex-col shrink-0"
        style={{ width: isCollapsed ? '72px' : `${settings.branding.sidebarWidth}px` }}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-4 gap-3 border-b border-slate-800 shrink-0">
          <span className="text-2xl">{settings.branding.appLogo}</span>
          {!isCollapsed && (
            <span className="font-extrabold text-white tracking-wider text-base truncate">
              {settings.branding.appName}
            </span>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 select-none">
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-xs font-semibold tracking-wide transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-primary text-primary-foreground font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
                title={isCollapsed ? item.name : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Collapse Toggle Footer */}
        <div className="p-3 border-t border-slate-800 shrink-0">
          <button
            onClick={toggleCollapse}
            className="w-full flex items-center justify-center p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 cursor-pointer min-h-[44px]"
            aria-label="Toggle Sidebar"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* ─── Mobile Slide-over Drawer ───────────────────────────────────── */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex select-none">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setMobileOpen(false)}
          />

          {/* Slide-over Drawer Content */}
          <div className="relative w-4/5 max-w-xs bg-[#0F172A] text-slate-200 flex flex-col h-full z-10 shadow-2xl border-r border-slate-800 animate-in slide-in-from-left duration-250">
            {/* Drawer Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{settings.branding.appLogo}</span>
                <span className="font-extrabold text-white text-base truncate">
                  {settings.branding.appName}
                </span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mobile Nav Links */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
              {allowedNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all min-h-[44px] ${
                      isActive
                        ? 'bg-primary text-primary-foreground font-bold shadow-lg'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Mobile Footer */}
            <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>{user?.name}</span>
              <button
                onClick={handleLogout}
                className="text-red-400 hover:text-red-300 font-bold flex items-center gap-1 min-h-[44px] px-2"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Main Workspace Wrapper ─────────────────────────────────────── */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 w-full min-w-0 max-w-full overflow-x-hidden ${
          isCollapsed ? 'md:pl-[72px]' : 'md:pl-[260px]'
        }`}
      >
        
        {/* Sticky Top Header */}
        <header className="sticky top-0 right-0 left-0 h-16 bg-card border-b border-border flex items-center justify-between px-4 sm:px-6 z-30 select-none shadow-sm shrink-0">
          
          {/* Left Controls: Hamburger Mobile Trigger + Search */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleMobileOpen}
              className="md:hidden p-2 rounded-xl text-foreground hover:bg-slate-100 dark:hover:bg-slate-900 border border-border min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              aria-label="Open Mobile Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search Bar */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 border border-border px-3.5 py-2.5 rounded-xl hover:bg-muted transition-colors w-60 text-left select-none min-h-[40px] cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>Search dashboard...</span>
              <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-card px-1.5 font-mono text-[10px] font-medium text-slate-400">
                <span>Ctrl</span>K
              </kbd>
            </button>
            <button
              onClick={() => setIsSearchOpen(true)}
              className="sm:hidden p-2 rounded-xl border border-border bg-card hover:bg-slate-100 dark:hover:bg-slate-900 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Tenant Selector Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsTenantOpen(!isTenantOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-card text-foreground hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer min-h-[40px]"
              >
                <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="max-w-[80px] sm:max-w-[120px] truncate">
                  {selectedTenantId === 'all'
                    ? 'All Tenants'
                    : tenants.find((t) => t.id === selectedTenantId)?.name || 'Select Tenant'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>

              {isTenantOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsTenantOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-card border border-border shadow-2xl rounded-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => {
                        setSelectedTenantId('all');
                        setIsTenantOpen(false);
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2 text-foreground min-h-[44px]"
                    >
                      <Layers className="h-4 w-4 text-slate-400" />
                      All Tenants
                    </button>
                    {tenants.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setSelectedTenantId(t.id);
                          setIsTenantOpen(false);
                          router.push(`/tenants/${t.id}`);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2 text-foreground min-h-[44px]"
                      >
                        <Building2 className="h-4 w-4 text-slate-400" />
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Theme Toggle Button */}
            <button
              onClick={() => {
                const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
                setTheme(next);
              }}
              className="p-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground bg-card hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center gap-1.5"
              title={`Theme: ${theme.toUpperCase()}`}
              aria-label="Toggle Theme"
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
                className="flex items-center gap-2 p-1 rounded-full border border-border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer min-h-[40px] min-w-[40px]"
                aria-label="User Menu"
              >
                <div className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase">
                  {user?.name?.slice(0, 2) || 'AD'}
                </div>
              </button>

              {isUserOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsUserOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 bg-card border border-border shadow-2xl rounded-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2.5 border-b border-border select-text">
                      <p className="text-xs font-bold text-foreground truncate">{user?.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
                      <span className="inline-flex mt-1.5 items-center rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 px-2 py-0.5 text-[9px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                        {user?.role}
                      </span>
                    </div>

                    <Link
                      href="/settings"
                      onClick={() => setIsUserOpen(false)}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2.5 text-foreground mt-1 min-h-[44px]"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Account Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2.5 text-red-600 dark:text-red-400 min-h-[44px]"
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

        {/* Workspace Canvas Container */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Footer */}
        <footer className="py-6 border-t border-border px-4 sm:px-8 text-center text-xs text-muted-foreground bg-card select-none">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>{settings.branding.footerText}</p>
            <div className="flex items-center gap-4">
              <span className="font-semibold text-slate-700 dark:text-slate-350">
                {settings.branding.companyName}
              </span>
              <span>•</span>
              <a href={`mailto:${settings.branding.supportEmail}`} className="hover:text-primary transition-colors">
                Support ({settings.branding.supportEmail})
              </a>
            </div>
          </div>
        </footer>

      </div>

      {/* Global Search CMD Window Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[15vh] px-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsSearchOpen(false)} />
          
          <div className="relative w-full max-w-xl bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 flex flex-col max-h-[400px] animate-in fade-in slide-in-from-top-4 duration-200">
            <div className="p-4 border-b border-border flex items-center gap-3 bg-background">
              <Search className="h-5 w-5 text-muted-foreground shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Type a screen or setting command..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent border-0 text-sm focus:outline-none placeholder-slate-400 text-foreground"
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="text-[10px] font-bold text-slate-400 hover:text-foreground uppercase tracking-wider p-2"
              >
                esc
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 py-1.5">
                Dashboard Modules & Navigation Commands
              </p>
              {filteredNavItems.length > 0 ? (
                filteredNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.name}
                      onClick={() => handleSearchNavigate(item.href)}
                      className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold text-foreground hover:bg-slate-100 dark:hover:bg-slate-900 text-left transition-colors min-h-[44px]"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-slate-400" />
                        {item.name}
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">Go to {item.name}</span>
                    </button>
                  );
                })
              ) : (
                <p className="text-xs text-center text-muted-foreground py-8">
                  No matching module command found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
