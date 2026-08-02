'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, ColumnDef } from '@/components/shared/DataTable';
import { TenantService } from '@/services/TenantService';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { User, Mail, Building2, UserMinus, ShieldCheck } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  tenantName: string;
  role: string;
  status: 'Active' | 'Inactive';
}

const mockAdmins: AdminUser[] = [
  { id: 'adm_1', name: 'Tony Stark', email: 'tony@stark.com', tenantName: 'Acme Corp', role: 'Tenant Admin', status: 'Active' },
  { id: 'adm_2', name: 'Bruce Banner', email: 'bruce@globex.com', tenantName: 'Globex', role: 'Tenant Admin', status: 'Active' },
  { id: 'adm_3', name: 'Steve Rogers', email: 'steve@soylent.com', tenantName: 'Soylent', role: 'Tenant Admin', status: 'Active' },
  { id: 'adm_4', name: 'Natasha Romanoff', email: 'natasha@initech.com', tenantName: 'Initech', role: 'Tenant Admin', status: 'Inactive' },
  { id: 'adm_5', name: 'Wanda Maximoff', email: 'wanda@umbrella.com', tenantName: 'Umbrella Corp', role: 'Tenant Admin', status: 'Active' },
];

export default function AdminsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [admins, setAdmins] = useState<AdminUser[]>(mockAdmins);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleStatus = (id: string) => {
    setAdmins(
      admins.map((adm) => {
        if (adm.id === id) {
          const nextStatus = adm.status === 'Active' ? 'Inactive' : 'Active';
          addToast({
            type: 'success',
            title: 'Admin Status Toggled',
            message: `${adm.name} has been set to ${nextStatus.toLowerCase()}.`,
          });
          return { ...adm, status: nextStatus };
        }
        return adm;
      })
    );
  };

  const columns: ColumnDef<AdminUser>[] = [
    {
      key: 'name',
      header: 'Administrator Name',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 font-bold shrink-0">
            <User className="h-4 w-4" />
          </div>
          <span className="font-bold text-slate-800 dark:text-slate-200">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email Address',
      cell: (row) => (
        <span className="text-muted-foreground flex items-center gap-1">
          <Mail className="h-3.5 w-3.5" />
          {row.email}
        </span>
      ),
    },
    {
      key: 'tenantName',
      header: 'Associated Workspace',
      sortable: true,
      cell: (row) => (
        <span className="font-semibold flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-slate-400" />
          {row.tenantName}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <Badge variant={row.status === 'Active' ? 'success' : 'secondary'}>{row.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex justify-end">
          {row.status === 'Active' ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/20"
              onClick={() => handleToggleStatus(row.id)}
            >
              <UserMinus className="mr-1.5 h-3.5 w-3.5" />
              Suspend Access
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
              onClick={() => handleToggleStatus(row.id)}
            >
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
              Activate Access
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tenant Administrators"
        description="Review local organization tenant owners directory, audit accounts creation dates, and suspend accesses."
      />

      <Card className="border-border bg-card p-6 shadow-sm">
        <DataTable
          data={admins}
          columns={columns}
          searchKey="name"
          searchPlaceholder="Search administrators by name..."
          pageSize={8}
          emptyStateTitle="No administrators registered"
        />
      </Card>
    </div>
  );
}
