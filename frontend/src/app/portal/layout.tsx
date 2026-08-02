import React from 'react';
import { AuthGuard } from '@/components/guards/guards';
import { EmployeePortalLayout } from '@/layouts/EmployeePortalLayout';

export default function AppPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <EmployeePortalLayout>{children}</EmployeePortalLayout>
    </AuthGuard>
  );
}
