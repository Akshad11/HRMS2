'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionMatrix } from '@/components/shared/PermissionMatrix';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShieldCheck, HelpCircle } from 'lucide-react';
import { usePermissions } from '@/hooks/queries';
import { Skeleton } from '@/components/shared/Skeleton';

export default function PermissionsPage() {
  const { data: permissionsList, isLoading } = usePermissions();
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);

  useEffect(() => {
    if (permissionsList) {
      // Map all loaded codes from the database as selected for reference
      setSelectedCodes(permissionsList.map((p) => p.code));
    }
  }, [permissionsList]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Permission Reference Directory"
        description="Comprehensive matrix of all granular API access keys and client scopes available on the system."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Reference matrix */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border bg-card p-6">
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-64 w-full" />
              </div>
            ) : (
              <PermissionMatrix
                selectedPermissions={selectedCodes}
                onChange={setSelectedCodes}
                readOnly={true} // Read-only reference matrix
              />
            )}
          </Card>
        </div>

        {/* Right Column: Explanatory panel */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <ShieldCheck className="h-4.5 w-4.5 text-emerald-500" />
                Security Guidelines
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Permissions represent atomic access nodes checked by the gateway routing layer and controller guards.
              </p>
              <p>
                <strong>System Scopes:</strong> prefixed with module namespaces (e.g. <code>tenant.*</code>). Only Super Admin and authorized platform roles possess global capabilities.
              </p>
              <p>
                <strong>Tenant Defaults:</strong> automatically inherited by local tenant database tables and user rows to restrict them to their single-tenant domain.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <HelpCircle className="h-4.5 w-4.5 text-blue-500" />
                FAQ
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <div>
                <p className="font-bold text-foreground">Can I add custom permission codes?</p>
                <p className="mt-1">Permission codes are anchored to the backend controller guards. Adding custom codes requires registering new endpoint decorators on NestJS.</p>
              </div>
              <div>
                <p className="font-bold text-foreground">How is row-level safety enforced?</p>
                <p className="mt-1">Row-level safety is managed by tenant filters appended to every database transaction in the database service layer.</p>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
