'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Department, Designation, Branch } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Building2,
  Briefcase,
  MapPin,
  GitFork,
  Plus,
  X,
  Users,
  Building,
  Edit2,
  Trash2,
  Search,
  CheckCircle2,
  Layers,
  Globe,
  Award,
  AlertTriangle,
} from 'lucide-react';

const GRADE_OPTIONS = [
  { value: 'L1', label: 'L1 - Executive / C-Suite' },
  { value: 'L2', label: 'L2 - Vice President / Director' },
  { value: 'L3', label: 'L3 - Senior Manager / Manager' },
  { value: 'L4', label: 'L4 - Lead / Staff Specialist' },
  { value: 'L5', label: 'L5 - Senior Professional' },
  { value: 'L6', label: 'L6 - Professional / Associate' },
  { value: 'L7', label: 'L7 - Intern / Trainee' },
];

export default function OrganizationPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'departments' | 'designations' | 'branches' | 'orgchart'>('departments');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Department fields
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [costCenter, setCostCenter] = useState('');

  // Designation fields
  const [desigTitle, setDesigTitle] = useState('');
  const [desigCode, setDesigCode] = useState('');
  const [desigGrade, setDesigGrade] = useState('L4');

  // Branch fields
  const [branchName, setBranchName] = useState('');
  const [branchCity, setBranchCity] = useState('');
  const [branchCountry, setBranchCountry] = useState('USA');
  const [isHQ, setIsHQ] = useState(false);
  const [branchLat, setBranchLat] = useState('');
  const [branchLng, setBranchLng] = useState('');
  const [branchRadius, setBranchRadius] = useState('200');

  // Delete Dialog State
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; type: 'department' | 'designation' | 'branch'; name: string } | null>(null);

  useEffect(() => {
    loadOrgData();
  }, []);

  async function loadOrgData() {
    setIsLoading(true);
    try {
      const [dList, dsList, bList] = await Promise.all([
        CompanyApiService.getDepartments(),
        CompanyApiService.getDesignations(),
        CompanyApiService.getBranches(),
      ]);
      setDepartments(dList);
      setDesignations(dsList);
      setBranches(bList);
    } catch (e) {
      console.error(e);
      addToast({ type: 'error', title: 'Data Load Failed', message: 'Could not retrieve organization structure.' });
    } finally {
      setIsLoading(false);
    }
  }

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditMode(false);
    setEditingId(null);
    setDeptName('');
    setDeptCode('');
    setCostCenter('');

    setDesigTitle('');
    setDesigCode('');
    setDesigGrade('L4');

    setBranchName('');
    setBranchCity('');
    setBranchCountry('USA');
    setIsHQ(false);
    setBranchLat('');
    setBranchLng('');
    setBranchRadius('200');

    setIsModalOpen(true);
  };

  // Open Edit Modals
  const handleEditDepartment = (dept: Department) => {
    setEditMode(true);
    setEditingId(dept.id);
    setDeptName(dept.name);
    setDeptCode(dept.code);
    setCostCenter(dept.costCenter || '');
    setIsModalOpen(true);
  };

  const handleEditDesignation = (ds: Designation) => {
    setEditMode(true);
    setEditingId(ds.id);
    setDesigTitle(ds.title);
    setDesigCode(ds.code);
    setDesigGrade(ds.grade || 'L4');
    setIsModalOpen(true);
  };

  const handleEditBranch = (b: any) => {
    setEditMode(true);
    setEditingId(b.id);
    setBranchName(b.name);
    setBranchCity(b.city);
    setBranchCountry(b.country || 'USA');
    setIsHQ(b.isHeadquarters || false);
    setBranchLat(b.latitude != null ? String(b.latitude) : '');
    setBranchLng(b.longitude != null ? String(b.longitude) : '');
    setBranchRadius(b.radiusMeters != null ? String(b.radiusMeters) : '200');
    setIsModalOpen(true);
  };

  // Submit Department (Add/Edit)
  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editMode && editingId) {
        await CompanyApiService.updateDepartment(editingId, { name: deptName, code: deptCode, costCenter });
        addToast({ type: 'success', title: 'Department Updated', message: `${deptName} updated successfully.` });
      } else {
        await CompanyApiService.createDepartment({ name: deptName, code: deptCode, costCenter });
        addToast({ type: 'success', title: 'Department Created', message: `${deptName} department created.` });
      }
      setIsModalOpen(false);
      loadOrgData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.response?.data?.message || err.message });
    }
  };

  // Submit Designation (Add/Edit)
  const handleSaveDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editMode && editingId) {
        await CompanyApiService.updateDesignation(editingId, { title: desigTitle, code: desigCode, grade: desigGrade });
        addToast({ type: 'success', title: 'Designation Updated', message: `${desigTitle} designation updated.` });
      } else {
        await CompanyApiService.createDesignation({ title: desigTitle, code: desigCode, grade: desigGrade });
        addToast({ type: 'success', title: 'Designation Created', message: `${desigTitle} designation created.` });
      }
      setIsModalOpen(false);
      loadOrgData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.response?.data?.message || err.message });
    }
  };

  // Submit Branch (Add/Edit)
  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const geoPayload = {
      latitude: branchLat !== '' ? Number(branchLat) : null,
      longitude: branchLng !== '' ? Number(branchLng) : null,
      radiusMeters: branchRadius !== '' ? Number(branchRadius) : 200,
    };
    try {
      if (editMode && editingId) {
        await CompanyApiService.updateBranch(editingId, { name: branchName, city: branchCity, country: branchCountry, isHeadquarters: isHQ, ...geoPayload });
        addToast({ type: 'success', title: 'Location Updated', message: `${branchName} office updated.` });
      } else {
        await CompanyApiService.createBranch({ name: branchName, city: branchCity, country: branchCountry, isHeadquarters: isHQ, ...geoPayload });
        addToast({ type: 'success', title: 'Location Created', message: `${branchName} office created.` });
      }
      setIsModalOpen(false);
      loadOrgData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.response?.data?.message || err.message });
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'department') {
        await CompanyApiService.deleteDepartment(deleteTarget.id);
        addToast({ type: 'success', title: 'Department Deleted', message: `${deleteTarget.name} has been removed.` });
      } else if (deleteTarget.type === 'designation') {
        await CompanyApiService.deleteDesignation(deleteTarget.id);
        addToast({ type: 'success', title: 'Designation Deleted', message: `${deleteTarget.name} has been removed.` });
      } else if (deleteTarget.type === 'branch') {
        await CompanyApiService.deleteBranch(deleteTarget.id);
        addToast({ type: 'success', title: 'Location Deleted', message: `${deleteTarget.name} has been removed.` });
      }
      setDeleteTarget(null);
      loadOrgData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.response?.data?.message || err.message });
    }
  };

  // Filtered lists
  const filteredDepartments = departments.filter(
    (d) => d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDesignations = designations.filter(
    (ds) => ds.title.toLowerCase().includes(searchQuery.toLowerCase()) || ds.code.toLowerCase().includes(searchQuery.toLowerCase()) || (ds.grade && ds.grade.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredBranches = branches.filter(
    (b) => b.name.toLowerCase().includes(searchQuery.toLowerCase()) || b.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Organization Structure Administration"
        description="Manage corporate business units, departments, grade designations, and branch office locations."
        actions={
          <Button onClick={handleOpenAddModal} className="font-semibold gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-md">
            <Plus className="h-4 w-4" />
            Add {activeTab === 'departments' ? 'Department' : activeTab === 'designations' ? 'Designation' : 'Branch'}
          </Button>
        }
      />

      {/* Filter and Navigation Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex border-b border-border md:border-b-0 gap-6 text-xs font-bold select-none overflow-x-auto">
          <button
            onClick={() => setActiveTab('departments')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'departments' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-extrabold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Departments ({departments.length})
          </button>
          <button
            onClick={() => setActiveTab('designations')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'designations' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-extrabold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            Grade Designations ({designations.length})
          </button>
          <button
            onClick={() => setActiveTab('branches')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'branches' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-extrabold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <MapPin className="h-4 w-4" />
            Office Locations ({branches.length})
          </button>
          <button
            onClick={() => setActiveTab('orgchart')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'orgchart' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-extrabold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <GitFork className="h-4 w-4" />
            Visual Org Tree
          </button>
        </div>

        {activeTab !== 'orgchart' && (
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-card border-border"
            />
          </div>
        )}
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="p-12 text-center text-muted-foreground space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium">Loading organization structure...</p>
        </div>
      ) : (
        <>
          {/* Departments Tab */}
          {activeTab === 'departments' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {filteredDepartments.map((dept) => (
                <div key={dept.id} className="bg-card border border-border hover:border-indigo-500/50 transition-all rounded-2xl p-5 space-y-4 shadow-xs relative group">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                      {dept.code}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {dept.costCenter || 'CC-100'}
                      </span>
                      {/* Admin Options */}
                      <button
                        onClick={() => handleEditDepartment(dept)}
                        title="Edit Department"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-colors ml-1"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget({ id: dept.id, type: 'department', name: dept.name })}
                        title="Delete Department"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">{dept.name}</h4>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-indigo-500" />
                      {dept._count?.employees || 0} Employees Assigned
                    </p>
                  </div>
                </div>
              ))}

              {filteredDepartments.length === 0 && (
                <div className="col-span-full p-8 border border-dashed border-border rounded-2xl text-center text-muted-foreground text-xs">
                  No departments found. Click "Add Department" to create one.
                </div>
              )}
            </div>
          )}

          {/* Grade Designations Tab */}
          {activeTab === 'designations' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {filteredDesignations.map((ds) => (
                <div key={ds.id} className="bg-card border border-border hover:border-indigo-500/50 transition-all rounded-2xl p-5 space-y-4 shadow-xs relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-lg border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-indigo-500" />
                      Grade {ds.grade || 'L4'}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-mono text-muted-foreground font-bold px-2 py-0.5 bg-muted rounded">
                        {ds.code}
                      </span>
                      {/* Admin Options */}
                      <button
                        onClick={() => handleEditDesignation(ds)}
                        title="Edit Grade Designation"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-colors ml-1"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget({ id: ds.id, type: 'designation', name: ds.title })}
                        title="Delete Designation"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">{ds.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-indigo-500" />
                      {GRADE_OPTIONS.find((g) => g.value === ds.grade)?.label || `Level ${ds.grade || 'L4'}`}
                    </p>
                  </div>
                </div>
              ))}

              {filteredDesignations.length === 0 && (
                <div className="col-span-full p-8 border border-dashed border-border rounded-2xl text-center text-muted-foreground text-xs">
                  No grade designations found. Click "Add Designation" to create one.
                </div>
              )}
            </div>
          )}

          {/* Office Locations / Branches Tab */}
          {activeTab === 'branches' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredBranches.map((b) => (
                <div key={b.id} className="bg-card border border-border hover:border-indigo-500/50 transition-all rounded-2xl p-5 space-y-4 shadow-xs flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Building className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-foreground">{b.name}</h4>
                        {b.isHeadquarters && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> HQ
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-indigo-500" />
                        {b.city}, {b.country || 'USA'}
                      </p>
                    </div>
                  </div>

                  {/* Admin Options */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEditBranch(b)}
                      title="Edit Office Location"
                      className="p-2 rounded-xl text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-colors"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: b.id, type: 'branch', name: b.name })}
                      title="Delete Office Location"
                      className="p-2 rounded-xl text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              {filteredBranches.length === 0 && (
                <div className="col-span-full p-8 border border-dashed border-border rounded-2xl text-center text-muted-foreground text-xs">
                  No office locations found. Click "Add Branch" to add a new office location.
                </div>
              )}
            </div>
          )}

          {/* Org Chart Tab */}
          {activeTab === 'orgchart' && (
            <div className="bg-card border border-border rounded-2xl p-8 space-y-6 shadow-xs text-center">
              <h3 className="text-base font-bold text-foreground">Corporate Reporting Hierarchy Tree</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Visual organizational chart depicting reporting relationships from CEO down through VP, Managers, and Team leads.
              </p>

              <div className="pt-6 space-y-6 flex flex-col items-center">
                <div className="p-4 bg-indigo-600 text-white rounded-2xl shadow-lg w-64 text-center">
                  <p className="font-bold text-sm">Sarah Jenkins</p>
                  <p className="text-[10px] opacity-90 font-mono">VP of Human Resources (CEO Line)</p>
                </div>
                <div className="w-0.5 h-8 bg-indigo-400" />
                <div className="grid grid-cols-2 gap-8">
                  <div className="p-4 bg-card border-2 border-indigo-400 rounded-2xl w-56 text-center shadow-xs">
                    <p className="font-bold text-xs text-foreground">Alex Rivera</p>
                    <p className="text-[10px] text-muted-foreground">Lead Architect · Eng (Grade L5)</p>
                  </div>
                  <div className="p-4 bg-card border-2 border-indigo-400 rounded-2xl w-56 text-center shadow-xs">
                    <p className="font-bold text-xs text-foreground">David Chen</p>
                    <p className="text-[10px] text-muted-foreground">Account Exec · Sales (Grade L3)</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-base font-bold text-foreground">
                {editMode ? 'Edit' : 'Add New'} {activeTab === 'departments' ? 'Department' : activeTab === 'designations' ? 'Grade Designation' : 'Office Location'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Department Form */}
            {activeTab === 'departments' && (
              <form onSubmit={handleSaveDepartment} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Department Name *</label>
                  <Input value={deptName} onChange={(e) => setDeptName(e.target.value)} required placeholder="e.g. Engineering & IT" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Department Code *</label>
                  <Input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} required placeholder="ENG" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Cost Center Code</label>
                  <Input value={costCenter} onChange={(e) => setCostCenter(e.target.value)} placeholder="CC-101" className="h-9 text-xs" />
                </div>
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                    {editMode ? 'Update Department' : 'Save Department'}
                  </Button>
                </div>
              </form>
            )}

            {/* Grade Designation Form */}
            {activeTab === 'designations' && (
              <form onSubmit={handleSaveDesignation} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Designation Title *</label>
                  <Input value={desigTitle} onChange={(e) => setDesigTitle(e.target.value)} required placeholder="e.g. Senior Product Manager" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Role Code *</label>
                  <Input value={desigCode} onChange={(e) => setDesigCode(e.target.value)} required placeholder="PM-01" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Grade Designation Level *</label>
                  <select
                    value={desigGrade}
                    onChange={(e) => setDesigGrade(e.target.value)}
                    className="w-full h-9 rounded-md border border-border bg-card px-3 text-xs text-foreground font-medium"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                    {editMode ? 'Update Designation' : 'Save Designation'}
                  </Button>
                </div>
              </form>
            )}

            {/* Office Location / Branch Form */}
            {activeTab === 'branches' && (
              <form onSubmit={handleSaveBranch} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Office Location Name *</label>
                  <Input value={branchName} onChange={(e) => setBranchName(e.target.value)} required placeholder="e.g. San Francisco Tech Campus" className="h-9 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-muted-foreground uppercase">City *</label>
                    <Input value={branchCity} onChange={(e) => setBranchCity(e.target.value)} required placeholder="San Francisco" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-muted-foreground uppercase">Country</label>
                    <Input value={branchCountry} onChange={(e) => setBranchCountry(e.target.value)} placeholder="USA" className="h-9 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-muted-foreground uppercase">Geofence Lat</label>
                    <Input type="number" step="any" value={branchLat} onChange={(e) => setBranchLat(e.target.value)} placeholder="19.0760" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-muted-foreground uppercase">Geofence Lng</label>
                    <Input type="number" step="any" value={branchLng} onChange={(e) => setBranchLng(e.target.value)} placeholder="72.8777" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-muted-foreground uppercase">Radius (m)</label>
                    <Input type="number" value={branchRadius} onChange={(e) => setBranchRadius(e.target.value)} placeholder="200" className="h-9 text-xs" />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isHQ"
                    checked={isHQ}
                    onChange={(e) => setIsHQ(e.target.checked)}
                    className="rounded border-border text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                  />
                  <label htmlFor="isHQ" className="text-xs font-semibold text-foreground cursor-pointer">
                    Set as Corporate Headquarters (HQ)
                  </label>
                </div>
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                    {editMode ? 'Update Location' : 'Save Location'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
          <div className="relative w-full max-w-sm bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Confirm Deletion</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Are you sure you want to delete <span className="font-bold text-foreground">{deleteTarget.name}</span>? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)} className="w-full">
                Cancel
              </Button>
              <Button onClick={handleConfirmDelete} className="w-full bg-red-600 hover:bg-red-700 text-white font-bold">
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
