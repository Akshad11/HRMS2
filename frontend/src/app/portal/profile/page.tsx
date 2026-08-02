'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { PortalApiService, PortalProfile } from '@/services/PortalApiService';
import { useUserStore } from '@/stores/useUserStore';
import { usePermissions } from '@/hooks/usePermissions';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Building,
  Briefcase,
  MapPin,
  Award,
  CreditCard,
  ShieldCheck,
  Edit3,
  CheckCircle2,
  Image as ImageIcon,
  X,
  Key,
  Shield,
  Search,
  Lock,
  Sparkles,
  Layers,
  FileCode,
  Check,
} from 'lucide-react';

export default function ProfilePage() {
  const { user, updateUser } = useUserStore();
  const { permissions } = usePermissions();
  const addToast = useNotificationStore((state) => state.addToast);
  const [profile, setProfile] = useState<PortalProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'roles_permissions'>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [permSearch, setPermSearch] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    avatar: '',
  });

  const loadProfile = () => {
    PortalApiService.getProfile()
      .then((data) => {
        setProfile(data);
        if (data.employee) {
          setFormData({
            firstName: data.employee.firstName || '',
            lastName: data.employee.lastName || '',
            phone: data.employee.phone || '',
            avatar: data.user.avatar || (data.employee as any).avatar || '',
          });
        }
      })
      .catch(console.error);
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleOpenEdit = () => {
    if (profile?.employee) {
      setFormData({
        firstName: profile.employee.firstName || '',
        lastName: profile.employee.lastName || '',
        phone: profile.employee.phone || '',
        avatar: profile.user.avatar || (profile.employee as any).avatar || '',
      });
    }
    setIsEditing(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await PortalApiService.updateProfile(formData);
      addToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your personal employee details have been updated.',
      });
      setIsEditing(false);
      loadProfile();

      // Update store
      updateUser({
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        avatar: formData.avatar || undefined,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || err.message || 'Failed to update profile.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const emp = profile?.employee;

  // Resolve active permissions list (from backend profile or fallback hook)
  const basePermissions =
    profile?.user?.permissions && profile.user.permissions.length > 0
      ? profile.user.permissions
      : permissions;

  const activePermissions = Array.from(new Set(basePermissions.map((p) => p.replace(/^tenant\./, ''))));

  // Filter permissions based on search query
  const filteredPermissions = activePermissions.filter((perm) =>
    perm.toLowerCase().includes(permSearch.toLowerCase().trim())
  );

  // Helper to resolve category for permission key
  const getPermissionCategory = (key: string) => {
    const prefix = key.split('.')[0];
    switch (prefix) {
      case 'employee':
      case 'employees':
      case 'hr':
        return { label: 'Workforce & HR', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' };
      case 'attendance':
        return { label: 'Time & Attendance', color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' };
      case 'leave':
        return { label: 'Leave & Absences', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' };
      case 'payroll':
        return { label: 'Payroll & Comp', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
      case 'asset':
      case 'assets':
        return { label: 'Asset Management', color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' };
      case 'helpdesk':
        return { label: 'Support Helpdesk', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
      case 'timesheet':
        return { label: 'Timesheets', color: 'text-teal-400 bg-teal-500/10 border-teal-500/30' };
      case 'documents':
        return { label: 'Document Vault', color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' };
      case 'tenant':
      case 'settings':
      case 'role':
        return { label: 'Tenant Security', color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30' };
      default:
        return { label: 'System Service', color: 'text-slate-400 bg-slate-500/10 border-slate-500/30' };
    }
  };

  return (
    <div className="space-y-8 select-none">
      <PageHeader
        title="My Employee Profile"
        description="View and manage your personal employee profile, contact info, department assignment, and security RBAC permissions."
      />

      {/* Header Profile Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          {formData.avatar ? (
            <img
              src={formData.avatar}
              alt="Avatar"
              className="h-20 w-20 rounded-full object-cover border-2 border-indigo-500 shadow-lg shrink-0"
            />
          ) : (
            <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-2xl font-extrabold shadow-lg shrink-0">
              {user?.name?.slice(0, 2) || 'EM'}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <h2 className="text-xl font-extrabold text-white">{user?.name}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {emp?.status || 'Active'}
              </span>
            </div>
            <p className="text-xs text-indigo-400 font-semibold">
              {emp?.designation?.title || 'Team Member'} · {emp?.department?.name || 'Operations'}
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-indigo-400" /> {user?.email}
              </span>
              <span className="flex items-center gap-1">
                <Building className="h-3.5 w-3.5 text-indigo-400" /> {emp?.branch?.name || 'Main HQ'}
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> ID: {emp?.employeeId || 'EMP-1001'}
              </span>
            </div>
          </div>
        </div>

        {/* Edit Button */}
        <Button
          onClick={handleOpenEdit}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] px-6 rounded-xl shadow-lg shrink-0 w-full md:w-auto"
        >
          <Edit3 className="h-4 w-4" /> Edit My Profile
        </Button>
      </div>

      {/* Navigation Tabs (Overview vs Roles & Permissions) */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <User className="h-4 w-4" />
          <span>Profile Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('roles_permissions')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'roles_permissions'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Key className="h-4 w-4" />
          <span>Roles & Permissions</span>
        </button>
      </div>

      {/* ─── TAB 1: PROFILE OVERVIEW ────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-200">
          {/* Personal & Contact Details */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-400" /> Personal & Contact Information
              </h3>
              <button
                onClick={handleOpenEdit}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
              >
                <Edit3 className="h-3 w-3" /> Edit
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">First Name</span>
                <span className="font-bold text-white">{emp?.firstName || '--'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Last Name</span>
                <span className="font-bold text-white">{emp?.lastName || '--'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Phone Contact</span>
                <span className="font-mono text-emerald-400 font-bold">{emp?.phone || 'Not Provided'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Work Email</span>
                <span className="font-mono text-white">{user?.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Joining Date</span>
                <span className="font-mono text-white">{emp?.joiningDate?.split('T')[0] || '2023-01-15'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Employment Status</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                  {emp?.status || 'Active'}
                </span>
              </div>
            </div>
          </div>

          {/* Financial & Org Details */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-lg">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <CreditCard className="h-4 w-4 text-indigo-400" /> Organization & Financial Info
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Department</span>
                <span className="font-bold text-white">{emp?.department?.name || 'General Operations'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Designation / Role</span>
                <span className="font-bold text-white">{emp?.designation?.title || 'Specialist'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Office Branch Location</span>
                <span className="font-bold text-white">{emp?.branch?.name || 'Main Headquarters'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Bank Account Direct Deposit</span>
                <span className="font-mono text-white">•••• •••• 4892</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Payroll Direct Status</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified Active
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: ROLES & PERMISSIONS ─────────────────────────────────── */}
      {activeTab === 'roles_permissions' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Security Summary Header Card */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border border-indigo-800/50 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-indigo-900/60 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Role-Based Access Control (RBAC)</span>
                </div>
                <h3 className="text-lg font-extrabold text-white">
                  Security Profile & Granted Permissions
                </h3>
                <p className="text-xs text-indigo-200">
                  Your portal capabilities and system actions are dynamically governed by backend permission grants.
                </p>
              </div>

              <div className="px-4 py-2 bg-slate-950 rounded-2xl border border-indigo-700/40 text-right shrink-0">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Assigned Role</span>
                <span className="text-sm font-extrabold text-indigo-400 font-mono">
                  {user?.role || 'Standard Employee'}
                </span>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs">
              <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Active Permissions</span>
                <span className="text-xl font-extrabold text-emerald-400">{activePermissions.length} Granted</span>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Tenant Boundary</span>
                <span className="text-sm font-extrabold text-white font-mono truncate block">
                  {user?.tenantId || 'acme-tenant'}
                </span>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Enforcement Mode</span>
                <span className="text-xs font-bold text-indigo-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Active Session Policy
                </span>
              </div>
            </div>
          </div>

          {/* Granular Granted Permissions Grid */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h4 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                  <Key className="h-4 w-4 text-indigo-400" />
                  Granted Permission Matrix ({filteredPermissions.length})
                </h4>
                <p className="text-xs text-slate-400">
                  Granular permission strings attached to your active user session.
                </p>
              </div>

              {/* Permission Filter Search Input */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Filter permissions..."
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  className="pl-9 bg-slate-950 border-slate-800 text-xs text-white h-9 rounded-xl"
                />
              </div>
            </div>

            {/* Permission Badges Grid */}
            {filteredPermissions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredPermissions.map((permKey) => {
                  const cat = getPermissionCategory(permKey);
                  return (
                    <div
                      key={permKey}
                      className="p-3.5 bg-slate-950/90 rounded-2xl border border-slate-800 space-y-2 flex flex-col justify-between hover:border-indigo-600/40 transition-all"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cat.color}`}>
                          {cat.label}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                          <Check className="h-3 w-3" /> Granted
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <code className="text-xs font-mono font-bold text-indigo-300 block truncate">
                          {permKey}
                        </code>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <Lock className="h-8 w-8 text-slate-500 mx-auto" />
                <p className="text-xs font-bold text-slate-400">No permissions match your filter query "{permSearch}".</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Edit Profile Modal overlay */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-5 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                  <Edit3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Edit My Profile</h3>
                  <p className="text-[11px] text-slate-400">Update your personal employee information.</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">First Name</label>
                  <Input
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="First Name"
                    className="bg-slate-950 border-slate-800 text-white text-xs h-9"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Last Name</label>
                  <Input
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Last Name"
                    className="bg-slate-950 border-slate-800 text-white text-xs h-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Phone Number</label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. +1 415 555 0192"
                  className="bg-slate-950 border-slate-800 text-white text-xs h-9 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                  <ImageIcon className="h-3.5 w-3.5 text-indigo-400" /> Avatar Image URL
                </label>
                <Input
                  value={formData.avatar}
                  onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                  placeholder="https://example.com/avatar.jpg"
                  className="bg-slate-950 border-slate-800 text-white text-xs h-9 font-mono"
                />
                <p className="text-[10px] text-slate-500">Provide an image URL for your profile avatar.</p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold h-9"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-5"
                >
                  {isSaving ? 'Saving...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
