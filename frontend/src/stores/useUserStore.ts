import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAccessToken } from '@/lib/api-client';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar?: string;
  permissions: string[];
  tenantId: string;
}

interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  login: (userData: { user: User; accessToken: string; refreshToken: string }) => void;
  updateUser: (userData: Partial<User>) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: ({ user, accessToken, refreshToken }) => {
        setAccessToken(accessToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('aegis-refresh-token', refreshToken);
          localStorage.setItem('aegis-selected-tenant-id', user.tenantId);
        }
        set({ user, isAuthenticated: true });
      },
      updateUser: (userData) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...userData } : null,
        }));
      },
      logout: () => {
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('aegis-refresh-token');
          localStorage.removeItem('aegis-selected-tenant-id');
        }
        set({ user: null, isAuthenticated: false });
      },
    }),
    {
      name: 'aegis-admin-user',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
