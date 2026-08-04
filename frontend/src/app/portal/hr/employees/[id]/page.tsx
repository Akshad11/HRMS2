'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CompanyApiService, Employee, Department, Designation } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Edit3,
  ShieldAlert,
  UserCheck,
  UserX,
  Mail,
  Phone,
  Calendar,
  Building2,
  Briefcase,
  DollarSign,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Lock,
} from 'lucide-react';

export default function EmployeeDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params?.id as string;

  const { hasAnyPermission } = usePermissions();
  const addToast = useNotificationStore((state) => state.addToast);

  const [loading, setLoading] = useState(true);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);

  // Permission Checks
  const canEdit = hasAnyPermission(['employees.edit', 'employee.manage', 'employees.create', 'hr.manage']);
  const canSuspend = hasAnyPermission(['employees.delete', 'employee.manage', 'hr.manage']);

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Form Fields
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [editDepartmentId, setEditDepartmentId] = useState('');
  const [editDesignationId, setEditDesignationId] = useState('');

  const fetchDetails = async () => {
    setLoading(true);
    try {
      // 1. Fetch Employee
      let empData: Employee | null = null;
      try {
        empData = await CompanyApiService.getEmployeeById(employeeId);
      } catch {
        const list = await CompanyApiService.getEmployees().catch(() => []);
        empData = list.find((e) => e.id === employeeId || e.employeeId === employeeId) || null;
      }

      if (!empData) {
        empData = null;
      }

      // 2. Fetch Meta (Departments / Designations)
      try {
        const [deptList, desigList] = await Promise.all([
          CompanyApiService.getDepartments(),
          CompanyApiService.getDesignations(),
        ]);
        setDepartments(deptList || []);
        setDesignations(desigList || []);
      } catch {
        // Ignore meta errors
      }

      if (empData) {
        setEmployee(empData);
        populateEditForm(empData);
      } else {
        addToast({
          type: 'error',
          title: 'Employee Not Found',
          message: `No employee record found for ID: ${employeeId}`,
        });
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load employee details.',
      });
    } finally {
      setLoading(false);
    }
  };

  const populateEditForm = (emp: Employee) => {
    setEditFirstName(emp.firstName || '');
    setEditLastName(emp.lastName || '');
    setEditEmail(emp.email || '');
    setEditPhone(emp.phone || '');
    setEditSalary(emp.salary ? String(emp.salary) : '');
    setEditDepartmentId(emp.departmentId || emp.department?.id || '');
    setEditDesignationId(emp.designationId || emp.designation?.id || '');
  };

  useEffect(() => {
    if (employeeId) {
      fetchDetails();
    }
  }, [employeeId]);

  // Handle Edit Submit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      addToast({ type: 'error', title: 'Permission Denied', message: 'Missing [employees.edit] permission.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedDept = departments.find((d) => d.id === editDepartmentId);
      const selectedDesig = designations.find((d) => d.id === editDesignationId);

      const updatePayload = {
        firstName: editFirstName,
        lastName: editLastName,
        email: editEmail,
        phone: editPhone,
        salary: Number(editSalary) || 0,
        departmentId: editDepartmentId || undefined,
        designationId: editDesignationId || undefined,
      };

      const updatedRes = await CompanyApiService.updateEmployee(employeeId, updatePayload);

      setEmployee((prev) =>
        prev
          ? {
              ...prev,
              ...(updatedRes || {}),
              firstName: editFirstName,
              lastName: editLastName,
              email: editEmail,
              phone: editPhone,
              salary: Number(editSalary) || 0,
              department: selectedDept ? { id: selectedDept.id, name: selectedDept.name, code: selectedDept.code } : prev.department,
              designation: selectedDesig ? { id: selectedDesig.id, title: selectedDesig.title, code: selectedDesig.code } : prev.designation,
            }
          : null
      );

      addToast({
        type: 'success',
        title: 'Employee Updated',
        message: `Successfully updated profile details for ${editFirstName} ${editLastName}.`,
      });
      setIsEditModalOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err?.response?.data?.message || 'Unable to save employee details.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Suspend / Reactivate Action
  const handleToggleSuspend = async () => {
    if (!canSuspend) {
      addToast({ type: 'error', title: 'Permission Denied', message: 'Missing [employees.delete] permission.' });
      return;
    }
    if (!employee) return;

    setIsSubmitting(true);
    const newStatus = employee.status === 'Active' ? 'Terminated' : 'Active';

    try {
      await CompanyApiService.updateEmployee(employee.id, { status: newStatus as any });
      setEmployee((prev) => (prev ? { ...prev, status: newStatus as any } : null));

      addToast({
        type: newStatus === 'Terminated' ? 'warning' : 'success',
        title: newStatus === 'Terminated' ? 'Account Suspended' : 'Account Reactivated',
        message: `Employee ${employee.firstName} ${employee.lastName}'s account is now ${newStatus === 'Terminated' ? 'Suspended / Inactive' : 'Active'}.`,
      });
      setIsSuspendModalOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err?.response?.data?.message || 'Failed to update employee status.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-400 font-mono text-xs space-y-3">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto text-blue-400" />
        <p>Loading Employee Details profile...</p>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="p-8 space-y-4">
        <Button onClick={() => router.push('/portal/hr')} variant="outline" size="sm" className="gap-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to HR Console
        </Button>
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-2">
          <AlertCircle className="h-8 w-8 text-amber-400 mx-auto" />
          <h3 className="text-sm font-bold text-white">Employee Profile Not Found</h3>
          <p className="text-xs text-slate-400">The requested employee record does not exist or has been removed.</p>
        </div>
      </div>
    );
  }

  const isSuspended = employee.status === 'Terminated' || employee.status === 'OnLeave';

  return (
    <HasPermission anyPermission={['hr.manage', 'employees.view', 'employees.view_all', 'employee.manage']}>
      <div className="space-y-6">
        
        {/* Back Navigation Bar */}
        <div className="flex items-center justify-between">
          <Button
            onClick={() => router.push('/portal/hr')}
            variant="outline"
            size="sm"
            className="bg-slate-900 border-slate-800 text-xs text-slate-300 hover:text-white gap-2 rounded-xl"
          >
            <ArrowLeft className="h-4 w-4 text-blue-400" />
            Back to HR Operations Console
          </Button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-mono">ID: {employee.id}</span>
          </div>
        </div>

        {/* ─── HEADER HERO CARD ─────────────────────────────────────────────────── */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/80 border border-slate-800 shadow-2xl text-white space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-blue-600/30 text-blue-400 flex items-center justify-center font-extrabold text-xl border border-blue-500/40 shadow-lg">
                {employee.firstName.slice(0, 1)}{employee.lastName.slice(0, 1)}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    {employee.firstName} {employee.lastName}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold ${
                      employee.status === 'Active' || !employee.status
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {employee.status === 'Active' || !employee.status ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </>
                    ) : (
                      <>
                        <UserX className="h-3.5 w-3.5" /> {employee.status === 'Terminated' ? 'Suspended' : employee.status}
                      </>
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono">
                  {employee.designation?.title || 'Staff Member'} • Code:{' '}
                  <strong className="text-blue-300">{employee.employeeId || `EMP-${employee.id.slice(-4)}`}</strong>
                </p>
              </div>
            </div>

            {/* Permission-Gated Action Buttons */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {/* EDIT BUTTON */}
              {canEdit ? (
                <Button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-2 min-h-[40px] rounded-xl shadow-lg shadow-blue-600/30"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit Employee
                </Button>
              ) : (
                <Button disabled variant="outline" className="opacity-50 text-xs gap-2 border-slate-800">
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                  Edit Locked (employees.edit)
                </Button>
              )}

              {/* SUSPEND / REACTIVATE BUTTON */}
              {canSuspend ? (
                <Button
                  onClick={() => setIsSuspendModalOpen(true)}
                  variant="outline"
                  className={`flex-1 sm:flex-initial text-xs font-bold gap-2 min-h-[40px] rounded-xl ${
                    employee.status === 'Active' || !employee.status
                      ? 'border-rose-900/60 text-rose-400 hover:bg-rose-950/40 hover:text-white'
                      : 'border-emerald-900/60 text-emerald-400 hover:bg-emerald-950/40 hover:text-white'
                  }`}
                >
                  {employee.status === 'Active' || !employee.status ? (
                    <>
                      <UserX className="h-4 w-4 text-rose-400" />
                      Suspend Account
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4 text-emerald-400" />
                      Reactivate Account
                    </>
                  )}
                </Button>
              ) : (
                <Button disabled variant="outline" className="opacity-50 text-xs gap-2 border-slate-800">
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                  Suspend Locked (employees.delete)
                </Button>
              )}
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="pt-4 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Department</span>
              <p className="font-bold text-slate-200 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-indigo-400" />
                {employee.department?.name || 'General'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Joining Date</span>
              <p className="font-bold text-slate-200 flex items-center gap-1.5 font-mono">
                <Calendar className="h-3.5 w-3.5 text-purple-400" />
                {employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString() : 'N/A'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Compensation</span>
              <p className="font-bold text-emerald-400 flex items-center gap-1.5 font-mono">
                <DollarSign className="h-3.5 w-3.5" />
                {employee.salary !== undefined && employee.salary !== null
                  ? `$${Number(employee.salary).toLocaleString()}/yr`
                  : '$0/yr'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Office Location</span>
              <p className="font-bold text-slate-200 flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-cyan-400" />
                {employee.branch?.name || 'WorkFlo Hitex HQ'}
              </p>
            </div>
          </div>
        </div>

        {/* ─── DETAILED INFORMATION PANELS ───────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Panel 1: Personal & Contact Information */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
              <Mail className="h-4 w-4 text-blue-400" />
              Personal & Contact Information
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">First Name:</span>
                <span className="font-bold text-white">{employee.firstName}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Last Name:</span>
                <span className="font-bold text-white">{employee.lastName}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Work Email:</span>
                <span className="font-bold text-blue-400 font-mono">{employee.email}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Phone Number:</span>
                <span className="font-bold text-slate-200 font-mono">{employee.phone || 'Not Provided'}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Account Status:</span>
                <span className="font-bold text-emerald-400">{employee.status || 'Active'}</span>
              </div>
            </div>
          </div>

          {/* Panel 2: Organization & Work Schedule */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
              <Building2 className="h-4 w-4 text-indigo-400" />
              Organization & Work Roster
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Department:</span>
                <span className="font-bold text-indigo-300">{employee.department?.name || 'Human Resources'}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Designation Title:</span>
                <span className="font-bold text-white">{employee.designation?.title || 'HR Manager'}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Assigned Shift:</span>
                <span className="font-bold text-emerald-400 font-mono">General Day (09:00 - 18:00)</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Reporting Line Manager:</span>
                <span className="font-bold text-slate-300">{employee.manager ? `${employee.manager.firstName} ${employee.manager.lastName}` : 'Direct VP / Head of Operations'}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <span className="text-slate-400">Branch Location:</span>
                <span className="font-bold text-cyan-300">{employee.branch?.name || 'WorkFlo Hitex, Hyderabad'}</span>
              </div>
            </div>
          </div>

        </div>

        {/* ─── EDIT EMPLOYEE MODAL ────────────────────────────────────────────── */}
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Edit3 className="h-4 w-4 text-blue-400" />
                  Edit Employee Record
                </h3>
                <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">First Name</label>
                    <Input value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)} required className="bg-slate-950 border-slate-800 text-white mt-1" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Last Name</label>
                    <Input value={editLastName} onChange={(e) => setEditLastName(e.target.value)} required className="bg-slate-950 border-slate-800 text-white mt-1" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Work Email</label>
                  <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} required className="bg-slate-950 border-slate-800 text-white mt-1" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Phone</label>
                    <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="bg-slate-950 border-slate-800 text-white mt-1" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Annual Salary ($)</label>
                    <Input type="number" value={editSalary} onChange={(e) => setEditSalary(e.target.value)} className="bg-slate-950 border-slate-800 text-white mt-1" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Department</label>
                    <select
                      value={editDepartmentId}
                      onChange={(e) => setEditDepartmentId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2.5 text-white mt-1 focus:outline-none"
                    >
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Designation</label>
                    <select
                      value={editDesignationId}
                      onChange={(e) => setEditDesignationId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2.5 text-white mt-1 focus:outline-none"
                    >
                      <option value="">Select Designation</option>
                      {designations.map((d) => (
                        <option key={d.id} value={d.id}>{d.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)} className="border-slate-800 text-slate-400 hover:text-white text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-5 rounded-xl">
                    {isSubmitting ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── SUSPEND / REACTIVATE CONFIRMATION MODAL ───────────────────────── */}
        {isSuspendModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center gap-3 text-amber-400 font-bold text-sm border-b border-slate-800 pb-3">
                <ShieldAlert className="h-5 w-5" />
                <span>Confirm Account Action</span>
              </div>

              <p className="text-xs text-slate-300">
                Are you sure you want to{' '}
                <strong className={employee.status === 'Active' || !employee.status ? 'text-rose-400' : 'text-emerald-400'}>
                  {employee.status === 'Active' || !employee.status ? 'Suspend / Terminate' : 'Reactivate'}
                </strong>{' '}
                the account of <strong>{employee.firstName} {employee.lastName}</strong>?
              </p>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <p>• Action will be audited under HR Operations scope.</p>
                <p>• Access permission status will update immediately.</p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsSuspendModalOpen(false)} className="border-slate-800 text-slate-400 hover:text-white text-xs">
                  Cancel
                </Button>
                <Button
                  onClick={handleToggleSuspend}
                  disabled={isSubmitting}
                  className={`font-bold text-xs px-5 rounded-xl text-white ${
                    employee.status === 'Active' || !employee.status
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isSubmitting ? 'Updating...' : employee.status === 'Active' || !employee.status ? 'Yes, Suspend Account' : 'Yes, Reactivate Account'}
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </HasPermission>
  );
}
