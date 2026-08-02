import React from 'react';
import { CompanyAdminLayout } from '@/layouts/CompanyAdminLayout';

export default function AppCompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CompanyAdminLayout>{children}</CompanyAdminLayout>;
}
