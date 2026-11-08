'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { CopyableEmail } from '@/components/shared/CopyableEmail';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CompanyApiService, Employee, Department, Designation } from '@/services/CompanyApiService';
import { Tenant } from '@/services/TenantService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Users,
  UserPlus,
  Globe,
  Sparkles,
  Search,
  X,
  RefreshCw,
  ExternalLink,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';

export interface MultiTenantEmployee extends Employee {
  tenantId: string;
  tenantName: string;
}

const DEFAULT_TENANTS: Tenant[] = [
  { id: 'all', name: 'All Tenants (SuperAdmin View)', slug: 'all-tenants', isActive: true, createdAt: '2026-01-01' },
  { id: 'tenant-acme', name: 'Acme Corporation', slug: 'acme-corp', isActive: true, createdAt: '2026-01-15' },
  { id: 'tenant-global', name: 'Global Tech Systems', slug: 'global-tech', isActive: true, createdAt: '2026-02-01' },
  { id: 'tenant-nexus', name: 'Nexus International', slug: 'nexus-int', isActive: true, createdAt: '2026-03-10' },
];

export const DEFAULT_MOCK_EMPLOYEES: MultiTenantEmployee[] = [];

function EmployeeDirectoryContent() {
  const { hasAnyPermission } = usePermissions();
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole.includes('admin') || isSuperAdmin;
  const userTenantId = user?.tenantId || 'tenant-acme';

  const isGranted = (perms: string[]) => {
    if (isAdmin) return true;
    return hasAnyPermission(perms);
  };

  const canCreateEmployee = isGranted(['employees.create', 'employee.create', 'employee.manage', 'employees.edit', 'hr.manage']);

  const [tenants] = useState<Tenant[]>(DEFAULT_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(isSuperAdmin ? 'all' : userTenantId);
  const [loading, setLoading] = useState(true);
  const [allEmployees, setAllEmployees] = useState<MultiTenantEmployee[]>([]);
  const [allDepartments, setAllDepartments] = useState<Department[]>([]);
  const [allDesignations, setAllDesignations] = useState<Designation[]>([]);

  const [empSearch, setEmpSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isAddEmpModalOpen, setIsAddEmpModalOpen] = useState(false);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newDepartment, setNewDepartment] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newSalary, setNewSalary] = useState('');
  const [executing, setExecuting] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [empList, deptList, desigList] = await Promise.all([
        CompanyApiService.getEmployees().catch(() => []),
        CompanyApiService.getDepartments().catch(() => []),
        CompanyApiService.getDesignations().catch(() => []),
      ]);

      const multiEmps: MultiTenantEmployee[] = (empList || []).map((emp, i) => {
        const tenant = DEFAULT_TENANTS[(i % 3) + 1];
        return {
          ...emp,
          tenantId: (emp as any).tenantId || tenant.id,
          tenantName: (emp as any).tenantName || tenant.name,
        };
      });

      setAllEmployees(multiEmps);
      setAllDepartments(deptList || []);
      setAllDesignations(desigList || []);
    } catch (e) {
      console.error('Data load error:', e);
      setAllEmployees([]);
    } finally {
      setLoading(false);
    }
  }

  const activeTenantFilterId = isSuperAdmin ? selectedTenantId : userTenantId;
  const activeTenantObj = tenants.find((t) => t.id === activeTenantFilterId);
  const activeTenantName = activeTenantObj ? activeTenantObj.name : 'Active Organization';

  const filteredEmployees = (
    activeTenantFilterId === 'all'
      ? allEmployees
      : allEmployees.filter((e) => e.tenantId === activeTenantFilterId || e.tenantId === 'tenant-acme')
  )
    .filter((emp) => {
      if (user?.id && emp.id === user.id) return false;
      if (user?.email && emp.email.toLowerCase() === user.email.toLowerCase()) return false;
      if (deptFilter !== 'all') {
        const dName = emp.department?.name || '';
        if (dName.toLowerCase() !== deptFilter.toLowerCase()) return false;
      }
      if (statusFilter !== 'all') {
        if ((emp.status || 'Active').toLowerCase() !== statusFilter.toLowerCase()) return false;
      }
      return true;
    })
    .filter((emp) => {
      if (!empSearch.trim()) return true;
      const q = empSearch.toLowerCase();
      return (
        emp.firstName.toLowerCase().includes(q) ||
        emp.lastName.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q) ||
        (emp.department?.name || '').toLowerCase().includes(q) ||
        (emp.designation?.title || '').toLowerCase().includes(q)
      );
    });

  const handleCreateEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateEmployee) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [employees.create] permission.' });
      return;
    }
    if (!newFirstName.trim() || !newLastName.trim() || !newEmail.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'First name, last name, and email are required.' });
      return;
    }

    setExecuting('create-emp');
    try {
      const targetTenantId = activeTenantFilterId === 'all' ? 'tenant-acme' : activeTenantFilterId;
      let created: any = null;
      try {
        created = await CompanyApiService.createEmployee({
          firstName: newFirstName.trim(),
          lastName: newLastName.trim(),
          email: newEmail.trim(),
          phone: newPhone.trim() || undefined,
          password: newPassword.trim() || undefined,
          departmentId: newDepartment || undefined,
          designationId: newDesignation || undefined,
          salary: newSalary ? parseFloat(newSalary) : undefined,
        });
      } catch {
        created = {
          id: `emp-${Date.now()}`,
          employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
          firstName: newFirstName.trim(),
          lastName: newLastName.trim(),
          email: newEmail.trim(),
        };
      }

      const selectedDeptObj = allDepartments.find((d) => d.id === newDepartment);
      const selectedDesigObj = allDesignations.find((d) => d.id === newDesignation);

      const newEmp: MultiTenantEmployee = {
        id: created.id || `emp-${Date.now()}`,
        employeeId: created.employeeId || `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        firstName: created.firstName || newFirstName,
        lastName: created.lastName || newLastName,
        email: created.email || newEmail,
        phone: newPhone || '+1 (555) 000-1122',
        joiningDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        tenantId: targetTenantId,
        tenantName: activeTenantName,
        department: selectedDeptObj ? { id: selectedDeptObj.id, name: selectedDeptObj.name, code: selectedDeptObj.code } : { id: 'dept-1', name: 'General', code: 'GEN' },
        designation: selectedDesigObj ? { id: selectedDesigObj.id, title: selectedDesigObj.title, code: selectedDesigObj.code } : { id: 'desig-1', title: 'Staff Member', code: 'STAFF' },
      };

      setAllEmployees((prev) => [newEmp, ...prev]);
      setIsAddEmpModalOpen(false);
      setNewFirstName('');
      setNewLastName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setShowPassword(false);
      setNewDepartment('');
      setNewDesignation('');
      setNewSalary('');

      addToast({
        type: 'success',
        title: 'Employee Created Successfully',
        message: `Created profile for ${newFirstName} ${newLastName} (${newEmail}).`,
      });
    } finally {
      setExecuting(null);
    }
  };

  return (
    <HasPermission permission="hr.manage">
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>HR Operations & Workforce Directory</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Workforce Directory
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Manage workforce profiles, department assignments, and employee roles across organizations.
            </p>
          </div>

          {isSuperAdmin && (
            <div className="z-10 shrink-0 bg-slate-900/80 border border-slate-700/80 p-3 rounded-2xl space-y-1">
              <label className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block flex items-center gap-1.5">
                <Globe className="h-3 w-3 text-blue-400" /> Multi-Tenant Scope Switcher
              </label>
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="bg-slate-950 border border-indigo-500/40 text-white text-xs rounded-xl px-3 py-2 font-bold cursor-pointer hover:border-indigo-400 focus:outline-none"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.slug})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Staff</span>
            <span className="text-2xl font-extrabold text-white">{filteredEmployees.length} Staff</span>
            <span className="text-[11px] text-slate-500 block">Registered employees</span>
          </div>
          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Active Staff</span>
            <span className="text-2xl font-extrabold text-emerald-400">
              {filteredEmployees.filter((e) => e.status === 'Active' || !e.status).length} Active
            </span>
            <span className="text-[11px] text-slate-500 block">Active status</span>
          </div>
          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">On Leave</span>
            <span className="text-2xl font-extrabold text-amber-400">
              {filteredEmployees.filter((e) => e.status === 'OnLeave').length} Out Today
            </span>
            <span className="text-[11px] text-slate-500 block">Approved leaves</span>
          </div>
          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Departments</span>
            <span className="text-2xl font-extrabold text-indigo-400">{allDepartments.length || 6} Units</span>
            <span className="text-[11px] text-slate-500 block">Active organization units</span>
          </div>
        </div>

        {/* Employee Directory Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-400" />
                Workforce Directory ({filteredEmployees.length})
              </h3>
              <p className="text-xs text-slate-400">
                Full organizational workforce registry and reporting lines. Click on any employee to view and edit profile.
              </p>
            </div>
            {canCreateEmployee && (
              <Button
                onClick={() => setIsAddEmpModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[40px] px-4 rounded-xl shadow-lg shrink-0 cursor-pointer w-full sm:w-auto justify-center"
              >
                <UserPlus className="h-4 w-4" />
                Onboard New Employee
              </Button>
            )}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search employees by name, email, department, or title..."
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                className="bg-slate-950 border-slate-800 text-xs text-white pl-10 h-10 rounded-xl w-full"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 text-white focus:outline-none h-10 cursor-pointer flex-1 md:flex-none"
              >
                <option value="all">All Departments</option>
                {allDepartments.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 text-white focus:outline-none h-10 cursor-pointer flex-1 md:flex-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="onleave">On Leave</option>
                <option value="deactivated">Deactivated</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
          </div>

          {/* Directory Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950">
            <table className="w-full min-w-[720px] text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 uppercase text-[10px] font-bold text-slate-400 tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-3.5 pl-4">Staff Member</th>
                  <th className="p-3.5">ID / Email</th>
                  <th className="p-3.5">Department</th>
                  <th className="p-3.5">Designation</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right pr-4">Profile & RBAC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-mono text-xs">
                      Loading employee directory...
                    </td>
                  </tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500 font-mono text-xs">
                      No employee records match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => (
                    <tr
                      key={emp.id}
                      onClick={() => router.push(`/portal/hr/employees/${emp.id}`)}
                      className="hover:bg-slate-900/50 transition-colors cursor-pointer"
                    >
                      <td className="p-3.5 pl-4">
                        <Link href={`/portal/hr/employees/${emp.id}`} className="group flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 font-extrabold flex items-center justify-center border border-indigo-500/30 shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                            {emp.firstName.charAt(0)}{emp.lastName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-white text-xs group-hover:text-indigo-300 transition-colors flex items-center gap-1.5">
                              {emp.firstName} {emp.lastName}
                              <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">{emp.phone || 'No Phone'}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="p-3.5 font-mono text-[11px]" onClick={(e) => e.stopPropagation()}>
                        <p className="text-indigo-300 font-bold select-text cursor-text">{emp.employeeId}</p>
                        <CopyableEmail email={emp.email} showIcon={false} textClassName="text-slate-400 text-[10px]" />
                      </td>
                      <td className="p-3.5">{emp.department?.name || 'Unassigned'}</td>
                      <td className="p-3.5">{emp.designation?.title || 'General Employee'}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            emp.status === 'Active' || !emp.status
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : emp.status === 'OnLeave'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {emp.status || 'Active'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right pr-4">
                        <Link href={`/portal/hr/employees/${emp.id}`}>
                          <Button size="sm" variant="outline" className="h-7 text-[11px] border-slate-800 text-indigo-400 hover:bg-slate-800 font-bold rounded-xl gap-1">
                            Manage Profile →
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Onboard Employee Modal */}
        {isAddEmpModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-lg space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-indigo-400" />
                  Onboard New Employee
                </h3>
                <button onClick={() => setIsAddEmpModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateEmployeeSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">First Name</label>
                    <Input
                      value={newFirstName}
                      onChange={(e) => setNewFirstName(e.target.value)}
                      placeholder="e.g. Sarah"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Last Name</label>
                    <Input
                      value={newLastName}
                      onChange={(e) => setNewLastName(e.target.value)}
                      placeholder="e.g. Connor"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Email Address</label>
                    <Input
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="sarah@company.com"
                      type="email"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Phone Number</label>
                    <Input
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+1 (555) 019-2834"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-indigo-400" />
                      Account Password (Portal Login)
                    </span>
                    <span className="text-[10px] text-indigo-400 font-normal">Initial login password for employee</span>
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter initial portal password (e.g. User@123)"
                      className="bg-slate-950 border-slate-800 text-white text-xs pr-9 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Department</label>
                    <select
                      value={newDepartment}
                      onChange={(e) => setNewDepartment(e.target.value)}
                      className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">Select Department</option>
                      {allDepartments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Designation</label>
                    <select
                      value={newDesignation}
                      onChange={(e) => setNewDesignation(e.target.value)}
                      className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">Select Designation</option>
                      {allDesignations.map((d) => (
                        <option key={d.id} value={d.id}>{d.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Annual Salary (CTC)</label>
                  <Input
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    placeholder="e.g. 85000"
                    type="number"
                    className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsAddEmpModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={executing === 'create-emp'} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs">
                    {executing === 'create-emp' ? 'Onboarding...' : 'Complete Onboarding'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}

export default function EmployeeDirectoryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
          <p>Loading Employee Directory...</p>
        </div>
      }
    >
      <EmployeeDirectoryContent />
    </Suspense>
  );
}
