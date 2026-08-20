'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, ColumnDef } from '@/components/shared/DataTable';
import { CompanyApiService, Employee, Department, Designation, Branch } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Users,
  Plus,
  Mail,
  Phone,
  Building2,
  MapPin,
  Briefcase,
  UserCheck,
  ExternalLink,
  Edit,
  Trash2,
  X,
  Clock,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';

export default function EmployeesPage() {
  const router = useRouter();
  const addToast = useNotificationStore((state) => state.addToast);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('User@123');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [salary, setSalary] = useState('0');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [empList, deptList, desigList, branchList, branding] = await Promise.all([
        CompanyApiService.getEmployees(),
        CompanyApiService.getDepartments(),
        CompanyApiService.getDesignations(),
        CompanyApiService.getBranches(),
        CompanyApiService.getTenantBranding(),
      ]);
      setEmployees(empList);
      setDepartments(deptList);
      setDesignations(desigList);
      setBranches(branchList);
      if (branding?.currencySymbol) {
        setCurrencySymbol(branding.currencySymbol);
      }
    } catch (e) {
      console.error(e);
      addToast({ type: 'error', title: 'Data Error', message: 'Failed to fetch employee directory.' });
    } finally {
      setIsLoading(false);
    }
  }

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !email) {
      addToast({ type: 'error', title: 'Validation Error', message: 'First name, last name, and email are required.' });
      return;
    }

    try {
      await CompanyApiService.createEmployee({
        firstName,
        lastName,
        email,
        password: password || 'User@123',
        phone,
        departmentId: departmentId || undefined,
        designationId: designationId || undefined,
        branchId: branchId || undefined,
        managerId: managerId || undefined,
        salary: isNaN(parseFloat(salary)) ? 0 : parseFloat(salary),
        status: 'Active',
      });

      addToast({ type: 'success', title: 'Employee Onboarded', message: `${firstName} ${lastName} has been added to workforce with portal credentials.` });
      setIsModalOpen(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('User@123');
      setPhone('');
      setDepartmentId('');
      setDesignationId('');
      setBranchId('');
      setManagerId('');
      setSalary('0');
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  const handleDeleteEmployee = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete and deactivate ${name}? This employee will be permanently removed and disabled from logging in.`)) {
      try {
        await CompanyApiService.deleteEmployee(id);
        addToast({
          type: 'success',
          title: 'Employee Removed',
          message: `${name} has been deleted and portal access deactivated.`,
        });
        loadData();
      } catch (err: any) {
        addToast({ type: 'error', title: 'Delete Failed', message: err.message || 'Could not delete employee.' });
      }
    }
  };

  const columns: ColumnDef<Employee>[] = [
    {
      key: 'name',
      header: 'Employee',
      sortable: true,
      cell: (row) => (
        <Link href={`/company/employees/${row.id}`} className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-xs shrink-0 group-hover:scale-105 transition-transform">
            {row.firstName.charAt(0)}{row.lastName.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate flex items-center gap-1.5">
              {row.firstName} {row.lastName}
            </p>
            <p className="text-[11px] text-muted-foreground font-mono">{row.employeeId}</p>
          </div>
        </Link>
      ),
    },
    {
      key: 'email',
      header: 'Contact',
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="text-foreground font-medium flex items-center gap-1.5">
            <Mail className="h-3 w-3 text-muted-foreground" />
            {row.email}
          </p>
          {row.phone && (
            <p className="text-muted-foreground text-[10px] flex items-center gap-1.5">
              <Phone className="h-2.5 w-2.5 text-muted-foreground" />
              {row.phone}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department & Role',
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground flex items-center gap-1.5">
            <Building2 className="h-3 w-3 text-indigo-500" />
            {row.department?.name || 'Unassigned'}
          </p>
          <p className="text-muted-foreground text-[10px] flex items-center gap-1.5">
            <Briefcase className="h-2.5 w-2.5 text-muted-foreground" />
            {row.designation?.title || 'Employee'}
          </p>
        </div>
      ),
    },
    {
      key: 'manager',
      header: 'Reporting Manager',
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          {row.manager ? (
            <p className="font-medium text-foreground flex items-center gap-1.5">
              <UserCheck className="h-3 w-3 text-emerald-500 shrink-0" />
              <span>{row.manager.firstName} {row.manager.lastName}</span>
            </p>
          ) : (
            <span className="text-muted-foreground text-[11px] italic">No Direct Manager</span>
          )}
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Branch Location',
      cell: (row) => (
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <MapPin className="h-3 w-3 text-red-500" />
          {row.branch?.name || 'Headquarters'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      cell: (row) => (
        <Badge variant={row.status === 'Active' ? 'success' : 'secondary'} className="text-[10px] font-bold">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'clockStatus',
      header: 'Today Punch Status',
      cell: (row) => {
        const att = row.todayAttendance;
        const currentStatus = att?.currentStatus || 'NOT_CLOCKED_IN';

        if (currentStatus === 'CLOCKED_IN') {
          return (
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 text-[10px] font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Clocked In
              </span>
              {att?.checkIn && (
                <p className="text-[10px] text-muted-foreground font-mono">
                  In: {att.checkIn}
                </p>
              )}
            </div>
          );
        }

        if (currentStatus === 'ON_BREAK') {
          return (
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900 text-[10px] font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                On Lunch / Break
              </span>
            </div>
          );
        }

        if (currentStatus === 'CLOCKED_OUT') {
          return (
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 text-[10px] font-bold">
                Clocked Out
              </span>
              {att?.checkOut && (
                <p className="text-[10px] text-muted-foreground font-mono">
                  Out: {att.checkOut}
                </p>
              )}
            </div>
          );
        }

        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-medium">
            Not Clocked In
          </span>
        );
      },
    },
    {
      key: 'salary',
      header: 'Compensation',
      cell: (row) => (
        <span className="text-xs font-mono font-semibold text-foreground">
          {currencySymbol}{(row.salary !== undefined && row.salary !== null ? row.salary : 0).toLocaleString()}/yr
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Link href={`/company/employees/${row.id}`}>
            <Button variant="outline" size="sm" className="h-7 text-xs font-semibold gap-1.5 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950">
              <Edit className="h-3 w-3" />
              View Details
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => handleDeleteEmployee(row.id, `${row.firstName} ${row.lastName}`, e)}
            className="h-7 text-xs font-semibold gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/60 border-red-200 dark:border-red-900/60"
            title="Delete Employee & Deactivate Account"
          >
            <Trash2 className="h-3 w-3" />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const getMappedDeptCode = (dept?: Department) => {
    if (!dept || !dept.code || !dept.code.trim()) return null;
    return dept.code.trim();
  };

  const selectedDept = departments.find((d) => d.id === departmentId);
  const currentYearYY = new Date().getFullYear().toString().slice(-2);
  const selectedDeptCode = selectedDept ? getMappedDeptCode(selectedDept) : null;
  const estimatedSeq = String(employees.length + 1).padStart(4, '0');
  const previewEmployeeId = selectedDeptCode ? `${currentYearYY}${selectedDeptCode}${estimatedSeq}` : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Directory"
        description="Manage your global workforce, onboard employees, and maintain organizational roles."
        actions={
          <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
            <Plus className="h-4 w-4" />
            Onboard Employee
          </Button>
        }
      />

      {/* Main DataTable */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-xs">
        <DataTable
          data={employees}
          columns={columns}
          searchKey="firstName"
          searchPlaceholder="Search employees by name or ID..."
          pageSize={10}
          onRowClick={(row) => router.push(`/company/employees/${row.id}`)}
          emptyStateTitle="No employees found"
          emptyStateDescription="Onboard your first employee to get started."
        />
      </div>

      {/* Onboard Employee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-base font-bold text-foreground">Onboard New Employee</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="space-y-4 text-xs">
              <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <span>Auto Employee ID (YYDDNNNN)</span>
                  {previewEmployeeId ? (
                    <span className="text-xs font-mono font-extrabold bg-indigo-600 text-white px-2.5 py-0.5 rounded-md shadow-xs">
                      {previewEmployeeId}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 px-2 py-0.5 rounded font-bold">
                      {selectedDept ? 'Department Code Missing' : 'Department Required'}
                    </span>
                  )}
                </div>

                {departments.length === 0 ? (
                  <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 p-2 rounded-lg border border-amber-200 dark:border-amber-800">
                    <span>No departments found in tenant. Please create a department in Organization Settings first.</span>
                    <Link href="/company/settings" className="font-bold underline hover:text-amber-900 text-[10px]">
                      Create Dept
                    </Link>
                  </div>
                ) : !departmentId ? (
                  <p className="text-[11px] text-muted-foreground">
                    Select a department below to use its tenant department code (<code className="font-mono text-indigo-600 dark:text-indigo-400">DD</code>).
                  </p>
                ) : !selectedDeptCode ? (
                  <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 p-2 rounded-lg border border-amber-200 dark:border-amber-800">
                    <span>Department &quot;{selectedDept?.name}&quot; has no code set. Please configure its code in Settings.</span>
                    <Link href="/company/settings" className="font-bold underline hover:text-amber-900 text-[10px]">
                      Configure Code
                    </Link>
                  </div>
                ) : (
                  <div className="text-[11px] text-indigo-900 dark:text-indigo-200 space-y-0.5">
                    <p className="font-mono text-[10px]">
                      Format: <span className="font-bold">YY</span> ({currentYearYY}) + <span className="font-bold">DD</span> ({selectedDeptCode} - {selectedDept?.name}) + <span className="font-bold">NNNN</span> ({estimatedSeq})
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">First Name *</label>
                  <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder="e.g. Sarah" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Last Name *</label>
                  <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required placeholder="e.g. Jenkins" className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Work Email *</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="sarah@acme.com" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <Lock className="h-3 w-3 text-indigo-500" />
                    Initial Login Password *
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="User@123"
                      className="h-9 text-xs font-mono pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase">Phone Number</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 415 555 0192" className="h-9 text-xs" />
              </div>

              {/* Reporting Manager Select */}
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                  Reporting Manager
                </label>
                <select
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                >
                  <option value="">No Direct Manager (Top Level / Self)</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId} - {emp.designation?.title || 'Employee'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Department</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Designation</label>
                  <select
                    value={designationId}
                    onChange={(e) => setDesignationId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Select Designation</option>
                    {designations.map((ds) => (
                      <option key={ds.id} value={ds.id}>{ds.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Branch Location</label>
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Select Branch</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Annual Compensation ({currencySymbol})</label>
                  <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Onboard Employee
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
