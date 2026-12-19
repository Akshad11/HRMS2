import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAccessToken } from '@/lib/api-client';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar?: string;
  isRootSeed?: boolean;
  permissions: string[];
  tenantId: string;
}

interface ImpersonationBackup {
  user: User;
  refreshToken: string;
  tenantName: string;
}

interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  impersonationBackup: ImpersonationBackup | null;
  login: (userData: { user: User; accessToken: string; refreshToken: string }) => void;
  startImpersonation: (payload: {
    tenantUser: User;
    accessToken: string;
    refreshToken: string;
    tenantName: string;
  }) => void;
  exitImpersonation: () => void;
  updateUser: (userData: Partial<User>) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      impersonationBackup: null,
      login: ({ user, accessToken, refreshToken }) => {
        setAccessToken(accessToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('rostryx-refresh-token', refreshToken);
          localStorage.setItem('rostryx-selected-tenant-id', user.tenantId);
        }
        set({ user, isAuthenticated: true, impersonationBackup: null });
      },
      startImpersonation: ({ tenantUser, accessToken, refreshToken, tenantName }) => {
        const currentUser = get().user;
        const currentRefresh =
          typeof window !== 'undefined' ? localStorage.getItem('rostryx-refresh-token') || '' : '';
        const currentAccess =
          typeof window !== 'undefined' ? localStorage.getItem('rostryx-access-token') || '' : '';
        if (typeof window !== 'undefined' && currentAccess) {
          localStorage.setItem('rostryx-root-access-token', currentAccess);
        }
        setAccessToken(accessToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('rostryx-refresh-token', refreshToken);
          localStorage.setItem('rostryx-selected-tenant-id', tenantUser.tenantId);
        }
        set({
          impersonationBackup: currentUser
            ? { user: currentUser, refreshToken: currentRefresh, tenantName }
            : null,
          user: tenantUser,
          isAuthenticated: true,
        });
      },
      exitImpersonation: () => {
        const backup = get().impersonationBackup;
        if (!backup) return;
        const rootAccess =
          typeof window !== 'undefined' ? localStorage.getItem('rostryx-root-access-token') : null;
        if (rootAccess) {
          setAccessToken(rootAccess);
          localStorage.removeItem('rostryx-root-access-token');
        }
        if (typeof window !== 'undefined') {
          localStorage.setItem('rostryx-refresh-token', backup.refreshToken);
          localStorage.setItem('rostryx-selected-tenant-id', backup.user.tenantId || '');
        }
        set({ user: backup.user, isAuthenticated: true, impersonationBackup: null });
      },
      updateUser: (userData) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...userData } : null,
        }));
      },
      logout: () => {
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('rostryx-refresh-token');
          localStorage.removeItem('rostryx-selected-tenant-id');
          localStorage.removeItem('rostryx-root-access-token');
        }
        set({ user: null, isAuthenticated: false, impersonationBackup: null });
      },
    }),
    {
      name: 'rostryx-admin-user',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        impersonationBackup: state.impersonationBackup,
      }),
    }
  )
);
