'use client';

import React, { useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useUserStore } from '@/stores/useUserStore';
import { SettingsService } from '@/services/SettingsService';

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const theme = useThemeStore((state) => state.theme);
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Load backend system settings only if authenticated as super_admin
    const user = useUserStore.getState().user;
    if (isAuthenticated && user?.role === 'super_admin') {
      SettingsService.getSettings()
        .then((data) => {
          updateSettings(() => data);
        })
        .catch(() => {
          // Ignore failures (e.g. backend down or unauthorized)
        });
    }
  }, [isAuthenticated, updateSettings]);

  useEffect(() => {
    if (!mounted) return;

    // Apply branding colors and styles
    const root = document.documentElement;
    const primary = settings.branding.primaryColor;
    const secondary = settings.branding.secondaryColor;
    const accent = settings.branding.accentColor;

    // Set CSS variables
    root.style.setProperty('--color-primary-dynamic', primary);
    root.style.setProperty('--color-secondary-dynamic', secondary);
    root.style.setProperty('--color-accent-dynamic', accent);
    
    // Set border radius
    let radius = '0.5rem';
    if (settings.branding.borderRadius === 'none') radius = '0';
    else if (settings.branding.borderRadius === 'sm') radius = '0.25rem';
    else if (settings.branding.borderRadius === 'md') radius = '0.375rem';
    else if (settings.branding.borderRadius === 'lg') radius = '0.75rem';
    else if (settings.branding.borderRadius === 'full') radius = '9999px';
    root.style.setProperty('--radius-dynamic', radius);

    // Set Font Family
    let font = 'Inter, sans-serif';
    if (settings.branding.typography === 'Outfit') font = '"Outfit", sans-serif';
    else if (settings.branding.typography === 'Roboto') font = '"Roboto", sans-serif';
    else if (settings.branding.typography === 'system') font = 'system-ui, sans-serif';
    root.style.setProperty('--font-sans-dynamic', font);

    // Set page title
    document.title = settings.branding.appName;

    // Set favicon if exists
    let faviconLink = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!faviconLink) {
      faviconLink = document.createElement('link');
      faviconLink.rel = 'icon';
      document.getElementsByTagName('head')[0].appendChild(faviconLink);
    }
    // Canvas draw logo as emoji favicon
    if (settings.branding.favicon && settings.branding.favicon.length < 4) {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = '28px serif';
        ctx.fillText(settings.branding.favicon, 0, 28);
        faviconLink.href = canvas.toDataURL();
      }
    } else {
      faviconLink.href = settings.branding.favicon || '/favicon.ico';
    }
  }, [settings, mounted]);

  useEffect(() => {
    if (!mounted) return;

    // Apply dark mode class
    const root = document.documentElement;
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const activeTheme = theme === 'system' ? systemTheme : theme;

    if (activeTheme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [theme, mounted]);

  if (!mounted) {
    return <div className="invisible">{children}</div>;
  }

  return (
    <div style={{ fontFamily: 'var(--font-sans-dynamic, Inter, sans-serif)' }} className="min-h-screen bg-background text-foreground">
      {children}
    </div>
  );
}
