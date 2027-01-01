import { apiClient } from '@/lib/api-client';
import { resolveFileUrl } from '@/lib/file-url';

export interface CompanyStats {
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  onLeaveToday: number;
  openJobs: number;
  pendingApprovals: number;
  attendanceRate: number;
}

export interface CreateEmployeeDto {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  phone?: string;
  joiningDate?: string;
  salary?: number;
  status?: 'Active' | 'OnLeave' | 'Terminated' | 'Deactivated';
  departmentId?: string;
  designationId?: string;
  branchId?: string;
  managerId?: string;
}

export interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  gender?: 'Male' | 'Female' | 'Other';
  joiningDate: string;
  salary?: number;
  status: 'Active' | 'OnLeave' | 'Terminated' | 'Deactivated';
  departmentId?: string;
  designationId?: string;
  branchId?: string;
  managerId?: string;
  shiftId?: string;
  department?: { id: string; name: string; code: string };
  designation?: { id: string; title: string; code: string };
  branch?: { id: string; name: string; city: string };
  shift?: { id: string; name: string; startTime: string; endTime: string; breakDuration: number };
  manager?: { id: string; firstName: string; lastName: string; employeeId: string };
  avatar?: string;
  todayAttendance?: {
    currentStatus: 'CLOCKED_IN' | 'ON_BREAK' | 'CLOCKED_OUT' | 'NOT_CLOCKED_IN';
    checkIn?: string | null;
    checkOut?: string | null;
    status?: string;
  };
}

export interface Department {
  id: string;
  name: string;
  code: string;
  costCenter?: string;
  permissions?: string[];
  _count?: { employees: number };
}

export interface Designation {
  id: string;
  title: string;
  code: string;
  grade?: string;
  _count?: { employees: number };
}

export interface Branch {
  id: string;
  name: string;
  city: string;
  country: string;
  isHeadquarters: boolean;
  _count?: { employees: number };
}

export interface LeaveRequest {
  id: string;
  tenantId?: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason?: string;
  employee?: { id?: string; firstName: string; lastName: string; employeeId: string; manager?: { id: string; firstName: string; lastName: string } };
}

export interface LeaveAllocation {
  id: string;
  employeeId: string;
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
  employee?: { id?: string; firstName: string; lastName: string; employeeId: string; department?: Department };
  createdAt?: string;
  updatedAt?: string;
}

export interface Holiday {
  id: string;
  title: string;
  date: string;
  isMandatory: boolean;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  breakDuration: number;
  _count?: { employees: number };
}

export interface PayrollConfig {
  id?: string;
  basicPercentage: number;
  hraPercentage: number;
  pfEnabled: boolean;
  esiEnabled: boolean;
  taxSlabType: string;
  payCycleDay?: number;
}

export interface Asset {
  id: string;
  name: string;
  category: string;
  serialNumber: string;
  status: 'Assigned' | 'Available' | 'Maintenance';
  assignedTo?: { firstName: string; lastName: string; employeeId: string };
}

export interface DocumentItem {
  id: string;
  title: string;
  description?: string;
  category: string;
  fileUrl: string;
  fileSize: string;
  visibilityScope?: 'ALL' | 'TARGETED' | string;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED' | string;
  confidentialityLevel?: 'PUBLIC' | 'INTERNAL_ONLY' | 'CONFIDENTIAL' | 'STRICTLY_CONFIDENTIAL';
  targetDepartment?: string;
  requiresAcknowledgment?: boolean;
  watermarkEnabled?: boolean;
  restrictDownload?: boolean;
  version?: string;
  effectiveDate?: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
  employee?: { id?: string; firstName: string; lastName: string; employeeId?: string; email?: string };
  uploadedBy?: { id: string; email: string };
  targets?: any[];
}

export interface JobOpening {
  id: string;
  title: string;
  vacancies: number;
  status: 'Open' | 'Interviewing' | 'Closed';
  department?: { name: string };
}

export interface PerformanceReview {
  id: string;
  reviewer: string;
  rating: number;
  reviewCycle: string;
  status: 'Pending' | 'InReview' | 'Completed';
  employee?: { firstName: string; lastName: string };
}

export interface HelpdeskTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'InProgress' | 'Resolved' | 'Closed';
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  createdAt?: string;
}

export interface TenantBranding {
  id?: string;
  companyName: string;
  primaryColor?: string;
  secondaryColor?: string;
  logoUrl?: string;
  workDays?: string;
  currencySymbol?: string;
  currencyCode?: string;
  employeeIdFormat?: string;
  employeeIdCounter?: number;
}

export class CompanyApiService {
  // Stats & Dashboard
  static async getDashboardStats(): Promise<CompanyStats> {
    const response = await apiClient.get<CompanyStats>('/company/dashboard/stats');
    return response.data;
  }

  // Employees
  static async getEmployees(status?: string): Promise<Employee[]> {
    const url = status && status !== 'all' ? `/company/employees?status=${encodeURIComponent(status)}` : '/company/employees';
    const response = await apiClient.get<Employee[]>(url);
    return response.data || [];
  }

  static async getEmployeeById(id: string): Promise<Employee> {
    const response = await apiClient.get<Employee>(`/company/employees/${id}`);
    return response.data;
  }

  static async createEmployee(dto: CreateEmployeeDto): Promise<Employee> {
    const response = await apiClient.post<Employee>('/company/employees', dto);
    return response.data;
  }

  static async updateEmployee(id: string, dto: Partial<CreateEmployeeDto>): Promise<Employee> {
    const response = await apiClient.put<Employee>(`/company/employees/${id}`, dto);
    return response.data;
  }

  static async resetEmployeePassword(id: string, newPassword: string): Promise<{ message: string }> {
    const response = await apiClient.post<{ message: string }>(`/company/employees/${id}/reset-password`, { newPassword });
    return response.data;
  }

  static async deleteEmployee(id: string): Promise<void> {
    await apiClient.delete(`/company/employees/${id}`);
  }

  // Organization
  static async getDepartments(): Promise<Department[]> {
    const response = await apiClient.get<Department[]>('/company/organization/departments');
    return response.data || [];
  }

  static async createDepartment(dto: { name: string; code: string; costCenter?: string; permissions?: string[] }): Promise<Department> {
    const response = await apiClient.post<Department>('/company/organization/departments', dto);
    return response.data;
  }

  static async updateDepartment(id: string, dto: { name?: string; code?: string; costCenter?: string; permissions?: string[] }): Promise<Department> {
    const response = await apiClient.put<Department>(`/company/organization/departments/${id}`, dto);
    return response.data;
  }

  static async updateDepartmentPermissions(id: string, permissions: string[]): Promise<Department> {
    const response = await apiClient.put<Department>(`/company/organization/departments/${id}/permissions`, { permissions });
    return response.data;
  }

  static async deleteDepartment(id: string): Promise<void> {
    await apiClient.delete(`/company/organization/departments/${id}`);
  }

  static async getDesignations(): Promise<Designation[]> {
    const response = await apiClient.get<Designation[]>('/company/organization/designations');
    return response.data || [];
  }

  static async createDesignation(dto: { title: string; code: string; grade?: string }): Promise<Designation> {
    const response = await apiClient.post<Designation>('/company/organization/designations', dto);
    return response.data;
  }

  static async updateDesignation(id: string, dto: { title?: string; code?: string; grade?: string }): Promise<Designation> {
    const response = await apiClient.put<Designation>(`/company/organization/designations/${id}`, dto);
    return response.data;
  }

  static async deleteDesignation(id: string): Promise<void> {
    await apiClient.delete(`/company/organization/designations/${id}`);
  }

  static async getBranches(): Promise<Branch[]> {
    const response = await apiClient.get<Branch[]>('/company/organization/branches');
    return response.data || [];
  }

  static async createBranch(dto: { name: string; city: string; country?: string; isHeadquarters?: boolean; latitude?: number | null; longitude?: number | null; radiusMeters?: number | null }): Promise<Branch> {
    const response = await apiClient.post<Branch>('/company/organization/branches', dto);
    return response.data;
  }

  static async updateBranch(id: string, dto: { name?: string; city?: string; country?: string; isHeadquarters?: boolean; latitude?: number | null; longitude?: number | null; radiusMeters?: number | null }): Promise<Branch> {
    const response = await apiClient.put<Branch>(`/company/organization/branches/${id}`, dto);
    return response.data;
  }

  static async deleteBranch(id: string): Promise<void> {
    await apiClient.delete(`/company/organization/branches/${id}`);
  }

  // Leave Requests
  static async getLeaveRequests(): Promise<LeaveRequest[]> {
    const response = await apiClient.get<LeaveRequest[]>('/company/leave');
    return response.data || [];
  }

  static async createLeaveRequest(dto: { employeeId: string; leaveType: string; startDate: string; endDate: string; daysCount?: number; reason?: string }): Promise<LeaveRequest> {
    const response = await apiClient.post<LeaveRequest>('/company/leave', dto);
    return response.data;
  }

  static async updateLeaveStatus(id: string, status: 'Approved' | 'Rejected'): Promise<void> {
    await apiClient.put(`/company/leave/${id}/status`, { status });
  }

  // Leave Allocations
  static async getLeaveAllocations(employeeId?: string): Promise<LeaveAllocation[]> {
    const response = await apiClient.get<LeaveAllocation[]>('/company/leave/allocations', {
      params: employeeId ? { employeeId } : undefined,
    });
    return response.data || [];
  }

  static async setLeaveAllocation(dto: { employeeId?: string; departmentId?: string; leaveType?: string; allocatedDays?: number }): Promise<any> {
    const response = await apiClient.post<any>('/company/leave/allocations', dto);
    return response.data;
  }

  static async deleteLeaveAllocation(id: string): Promise<void> {
    await apiClient.delete(`/company/leave/allocations/${id}`);
  }

  // Holidays
  static async getHolidays(): Promise<Holiday[]> {
    const response = await apiClient.get<Holiday[]>('/company/holidays');
    return response.data || [];
  }

  static async createHoliday(dto: any): Promise<any> {
    const response = await apiClient.post('/company/holidays', dto);
    return response.data;
  }

  static async deleteHoliday(id: string): Promise<any> {
    const response = await apiClient.delete(`/company/holidays/${id}`);
    return response.data;
  }

  // Payroll Config
  static async getPayrollConfig(): Promise<PayrollConfig> {
    const response = await apiClient.get<PayrollConfig>('/company/payroll/config');
    return response.data;
  }

  static async updatePayrollConfig(dto: Partial<PayrollConfig>): Promise<PayrollConfig> {
    const response = await apiClient.put<PayrollConfig>('/company/payroll/config', dto);
    return response.data;
  }

  static async runPayroll(month: string = 'July 2026'): Promise<any> {
    const response = await apiClient.post('/company/payroll/run', { month });
    return response.data;
  }

  // Assets
  static async getAssets(): Promise<Asset[]> {
    const response = await apiClient.get<Asset[]>('/company/assets');
    return response.data || [];
  }

  static async createAsset(dto: any): Promise<Asset> {
    const response = await apiClient.post<Asset>('/company/assets', dto);
    return response.data;
  }

  static async updateAsset(id: string, dto: any): Promise<Asset> {
    const response = await apiClient.put<Asset>(`/company/assets/${id}`, dto);
    return response.data;
  }

  static async deleteAsset(id: string): Promise<any> {
    const response = await apiClient.delete(`/company/assets/${id}`);
    return response.data;
  }

  // Documents
  static async getDocuments(): Promise<DocumentItem[]> {
    const response = await apiClient.get<DocumentItem[]>('/company/documents');
    const items = response.data || [];
    return items.map((doc) => ({
      ...doc,
      fileUrl: resolveFileUrl(doc.fileUrl),
    }));
  }

  static async createDocument(dto: any): Promise<DocumentItem> {
    const response = await apiClient.post<DocumentItem>('/company/documents', dto);
    return {
      ...response.data,
      fileUrl: resolveFileUrl(response.data?.fileUrl),
    };
  }

  static async updateDocument(id: string, dto: any): Promise<DocumentItem> {
    const response = await apiClient.put<DocumentItem>(`/company/documents/${id}`, dto);
    return {
      ...response.data,
      fileUrl: resolveFileUrl(response.data?.fileUrl),
    };
  }

  static async deleteDocument(id: string): Promise<any> {
    const response = await apiClient.delete(`/company/documents/${id}`);
    return response.data;
  }

  // Recruitment
  static async getJobOpenings(): Promise<JobOpening[]> {
    const response = await apiClient.get<JobOpening[]>('/company/recruitment/jobs');
    return response.data || [];
  }

  static async createJobOpening(dto: { title: string; departmentId?: string; vacancies?: number; status?: string }): Promise<JobOpening> {
    const response = await apiClient.post<JobOpening>('/company/recruitment/jobs', dto);
    return response.data;
  }

  // Performance
  static async getPerformanceReviews(): Promise<PerformanceReview[]> {
    const response = await apiClient.get<PerformanceReview[]>('/company/performance');
    return response.data || [];
  }

  static async createPerformanceReview(dto: any): Promise<PerformanceReview> {
    const response = await apiClient.post<PerformanceReview>('/company/performance', dto);
    return response.data;
  }

  // Helpdesk
  static async getHelpdeskTickets(): Promise<HelpdeskTicket[]> {
    const response = await apiClient.get<HelpdeskTicket[]>('/company/helpdesk');
    return response.data || [];
  }

  static async updateHelpdeskTicket(id: string, dto: Partial<HelpdeskTicket>): Promise<HelpdeskTicket> {
    const response = await apiClient.put<HelpdeskTicket>(`/company/helpdesk/${id}`, dto);
    return response.data;
  }

  // Audit Logs
  static async getAuditLogs(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/audit-logs');
    return response.data || [];
  }

  // Announcements
  static async getAnnouncements(): Promise<Announcement[]> {
    const response = await apiClient.get<Announcement[]>('/company/announcements');
    return response.data || [];
  }

  static async createAnnouncement(dto: Partial<Announcement>): Promise<Announcement> {
    const response = await apiClient.post<Announcement>('/company/announcements', dto);
    return response.data;
  }

  // Branding
  static async getTenantBranding(): Promise<TenantBranding> {
    try {
      const response = await apiClient.get<TenantBranding>('/company/branding');
      return response.data || { companyName: 'Acme Corporation' };
    } catch {
      return { companyName: 'Acme Corporation' };
    }
  }

  static async updateTenantBranding(dto: Partial<TenantBranding>): Promise<TenantBranding> {
    const response = await apiClient.put<TenantBranding>('/company/branding', dto);
    return response.data;
  }

  // Shift Management
  static async getShifts(): Promise<Shift[]> {
    const response = await apiClient.get<Shift[]>('/company/shifts');
    return response.data || [];
  }

  static async createShift(dto: { name: string; startTime: string; endTime: string; breakDuration?: number }): Promise<Shift> {
    const response = await apiClient.post<Shift>('/company/shifts', dto);
    return response.data;
  }

  static async deleteShift(id: string): Promise<void> {
    await apiClient.delete(`/company/shifts/${id}`);
  }

  static async assignEmployeeShift(employeeId: string, shiftId: string | null): Promise<Employee> {
    const response = await apiClient.put<Employee>(`/company/employees/${employeeId}/shift`, { shiftId });
    return response.data;
  }

  static async bulkAssignShift(employeeIds: string[], shiftId: string | null): Promise<void> {
    await apiClient.post('/company/shifts/bulk-assign', { employeeIds, shiftId });
  }

  // Attendance Management
  static async getAttendances(params?: string | {
    date?: string;
    startDate?: string;
    endDate?: string;
    employeeId?: string;
    departmentId?: string;
    status?: string;
  }): Promise<AttendanceRecord[]> {
    const queryParams = typeof params === 'string' ? { date: params } : params;
    const response = await apiClient.get<AttendanceRecord[]>('/company/attendance', {
      params: queryParams,
    });
    return response.data || [];
  }

  static async getAttendanceStats(date?: string): Promise<AttendanceStats> {
    const response = await apiClient.get<AttendanceStats>('/company/attendance/stats', {
      params: date ? { date } : undefined,
    });
    return response.data;
  }

  static async markManualAttendance(dto: any): Promise<AttendanceRecord> {
    const response = await apiClient.post<AttendanceRecord>('/company/attendance/manual', dto);
    return response.data;
  }

  static async bulkMarkAttendance(dto: { employeeIds: string[]; date: string; status: string }): Promise<any> {
    const response = await apiClient.post('/company/attendance/bulk', dto);
    return response.data;
  }

  static async regularizeAttendance(id: string, dto: any): Promise<AttendanceRecord> {
    const response = await apiClient.put<AttendanceRecord>(`/company/attendance/${id}/regularize`, dto);
    return response.data;
  }

  // SMTP Configuration
  static async getSmtpConfig(): Promise<SmtpConfig> {
    const response = await apiClient.get<SmtpConfig>('/company/smtp');
    return response.data;
  }

  static async updateSmtpConfig(dto: Partial<SmtpConfig>): Promise<SmtpConfig> {
    const response = await apiClient.put<SmtpConfig>('/company/smtp', dto);
    return response.data;
  }

  static async testSmtpConnection(dto: { testEmail: string; host?: string; port?: number; username?: string; password?: string; encryption?: string; fromEmail?: string; fromName?: string }): Promise<{ success: boolean; message: string; messageId?: string }> {
    const response = await apiClient.post<{ success: boolean; message: string; messageId?: string }>('/company/smtp/test', dto);
    return response.data;
  }

  // Email Templates & Management
  static async getEmailTemplates(category?: string): Promise<EmailTemplate[]> {
    const response = await apiClient.get<EmailTemplate[]>('/company/email-templates', {
      params: { category },
    });
    return response.data || [];
  }

  static async getEmailTemplateById(id: string): Promise<EmailTemplate> {
    const response = await apiClient.get<EmailTemplate>(`/company/email-templates/${id}`);
    return response.data;
  }

  static async createEmailTemplate(dto: Partial<EmailTemplate>): Promise<EmailTemplate> {
    const response = await apiClient.post<EmailTemplate>('/company/email-templates', dto);
    return response.data;
  }

  static async updateEmailTemplate(id: string, dto: Partial<EmailTemplate>): Promise<EmailTemplate> {
    const response = await apiClient.put<EmailTemplate>(`/company/email-templates/${id}`, dto);
    return response.data;
  }

  static async deleteEmailTemplate(id: string): Promise<void> {
    await apiClient.delete(`/company/email-templates/${id}`);
  }

  static async sendTestTemplateEmail(id: string, recipientEmail: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<{ success: boolean; message: string }>(`/company/email-templates/${id}/test`, { recipientEmail });
    return response.data;
  }

  static async sendEmailToRecipient(dto: {
    recipientEmail: string;
    recipientName?: string;
    templateId?: string;
    subject: string;
    body: string;
    variables?: Record<string, string>;
    cc?: string;
  }): Promise<{ success: boolean; message: string; messageId?: string; sentAt?: string; recipient?: string; subject?: string }> {
    const response = await apiClient.post<{ success: boolean; message: string; messageId?: string; sentAt?: string; recipient?: string; subject?: string }>(
      '/company/email-templates/send',
      dto,
    );
    return response.data;
  }


  // Organization Timesheets (HR View)
  static async getAllTimesheets(params?: {
    date?: string;
    month?: string;
    status?: string;
    employeeId?: string;
    departmentId?: string;
  }): Promise<TimesheetRecord[]> {
    const response = await apiClient.get<TimesheetRecord[]>('/company/timesheets', { params });
    return response.data || [];
  }

  static async updateTimesheetStatus(
    timesheetId: string,
    status: 'Approved' | 'Rejected',
    notes?: string,
  ): Promise<TimesheetRecord> {
    const response = await apiClient.put<TimesheetRecord>(`/company/timesheets/${timesheetId}/status`, {
      status,
      notes,
    });
    return response.data;
  }

  static async getPayrollRuns(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/payroll/runs');
    return response.data || [];
  }

  // Onboarding Tasks
  static async getOnboardingTasks(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/onboarding');
    return response.data || [];
  }

  static async createOnboardingTask(dto: { title: string; category?: string; assigneeRole?: string; dueDays?: number; employeeId?: string }): Promise<any> {
    const response = await apiClient.post('/company/onboarding', dto);
    return response.data;
  }

  static async updateOnboardingTask(id: string, dto: any): Promise<any> {
    const response = await apiClient.put(`/company/onboarding/${id}`, dto);
    return response.data;
  }

  static async deleteOnboardingTask(id: string): Promise<void> {
    await apiClient.delete(`/company/onboarding/${id}`);
  }

  // Training Courses
  static async getTrainingCourses(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/training');
    return response.data || [];
  }

  static async createTrainingCourse(dto: { title: string; category?: string; durationHours?: number; instructor?: string; enrolledCount?: number; completionRate?: number }): Promise<any> {
    const response = await apiClient.post('/company/training', dto);
    return response.data;
  }

  static async updateTrainingCourse(id: string, dto: any): Promise<any> {
    const response = await apiClient.put(`/company/training/${id}`, dto);
    return response.data;
  }

  static async deleteTrainingCourse(id: string): Promise<void> {
    await apiClient.delete(`/company/training/${id}`);
  }

  // Approval Workflows
  static async getApprovalWorkflows(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/workflows');
    return response.data || [];
  }

  static async createApprovalWorkflow(dto: { name: string; module?: string; steps?: string[]; isActive?: boolean }): Promise<any> {
    const response = await apiClient.post('/company/workflows', dto);
    return response.data;
  }

  static async updateApprovalWorkflow(id: string, dto: any): Promise<any> {
    const response = await apiClient.put(`/company/workflows/${id}`, dto);
    return response.data;
  }

  static async deleteApprovalWorkflow(id: string): Promise<void> {
    await apiClient.delete(`/company/workflows/${id}`);
  }

  // Statutory PII, Bulk Import, Expiry Alerts, Digital Letters & F&F Clearances
  static async bulkImportEmployees(rows: any[], dryRun = false): Promise<any> {
    const response = await apiClient.post('/company/employees/bulk-import', { rows, dryRun });
    return response.data;
  }

  static async updateEmployeeStatutory(id: string, dto: any): Promise<any> {
    const response = await apiClient.put(`/company/employees/${id}/statutory`, dto);
    return response.data;
  }

  static async revealEmployeeStatutory(id: string): Promise<any> {
    const response = await apiClient.get(`/company/employees/${id}/statutory/reveal`);
    return response.data;
  }

  static async getExpiryAlerts(days = 30): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/alerts/expiries', { params: { days } });
    return response.data || [];
  }

  static async generateEmployeeLetter(
    id: string,
    type: 'OFFER_LETTER' | 'APPOINTMENT_LETTER' | 'RELIEVING_LETTER',
  ): Promise<any> {
    const response = await apiClient.post(`/company/employees/${id}/letters`, { type });
    return response.data;
  }

  static async getExitClearances(employeeId: string): Promise<any[]> {
    const response = await apiClient.get<any[]>(`/company/employees/${employeeId}/exit-clearances`);
    return response.data || [];
  }

  static async createExitClearance(employeeId: string, dto: { department?: string; remarks?: string }): Promise<any> {
    const response = await apiClient.post(`/company/employees/${employeeId}/exit-clearances`, dto);
    return response.data;
  }

  static async updateExitClearance(clearanceId: string, dto: { status?: string; remarks?: string }): Promise<any> {
    const response = await apiClient.patch(`/company/exit-clearances/${clearanceId}`, dto);
    return response.data;
  }

  // Phase 3: Biometric Devices & Attendance Regularization
  static async getBiometricDevices(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/biometric/devices');
    return response.data || [];
  }

  static async createBiometricDevice(dto: { name: string; serialNumber: string; branchId?: string }): Promise<any> {
    const response = await apiClient.post('/company/biometric/devices', dto);
    return response.data;
  }

  static async deleteBiometricDevice(id: string): Promise<void> {
    await apiClient.delete(`/company/biometric/devices/${id}`);
  }

  static async getRegularizationRequests(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/attendance/regularizations');
    return response.data || [];
  }

  static async reviewRegularizationRequest(id: string, status: 'Approved' | 'Rejected'): Promise<any> {
    const response = await apiClient.patch(`/company/attendance/regularizations/${id}`, { status });
    return response.data;
  }

  // Phase 4: India Payroll, Variance Preview, Bank Advice, Expenses & Ad-hoc Payouts
  static async previewPayroll(month: string): Promise<any> {
    const response = await apiClient.get('/company/payroll/preview', { params: { month } });
    return response.data;
  }

  static async getBankAdvice(runId: string): Promise<any[]> {
    const response = await apiClient.get<any[]>(`/company/payroll/runs/${runId}/bank-advice`);
    return response.data || [];
  }

  static async getExpenseClaims(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/payroll/expenses');
    return response.data || [];
  }

  static async reviewExpenseClaim(id: string, status: 'Approved' | 'Rejected'): Promise<any> {
    const response = await apiClient.patch(`/company/payroll/expenses/${id}`, { status });
    return response.data;
  }

  static async getAdhocPayouts(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/payroll/adhoc');
    return response.data || [];
  }

  static async createAdhocPayout(dto: { employeeId: string; type: string; title: string; amount: number; month: string }): Promise<any> {
    const response = await apiClient.post('/company/payroll/adhoc', dto);
    return response.data;
  }

  static async deleteAdhocPayout(id: string): Promise<void> {
    await apiClient.delete(`/company/payroll/adhoc/${id}`);
  }

  // BGV Link Builder & Candidate Submissions
  static async getBgvLinks(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/company/bgv/links');
    return response.data || [];
  }

  static async createBgvLink(dto: {
    candidateName: string;
    candidateEmail: string;
    candidatePassword?: string;
    employeeId?: string;
    formTitle?: string;
    formSchema: any[];
    expiresInDays?: number;
    sendEmail?: boolean;
    appOrigin?: string;
  }): Promise<any> {
    const response = await apiClient.post('/company/bgv/links', dto);
    return response.data;
  }

  static async updateBgvLink(id: string, dto: { extendDays?: number; expiresAt?: string; status?: string }): Promise<any> {
    const response = await apiClient.patch(`/company/bgv/links/${id}`, dto);
    return response.data;
  }

  static async deleteBgvLink(id: string): Promise<void> {
    await apiClient.delete(`/company/bgv/links/${id}`);
  }

  static async getBgvSubmissions(linkId: string): Promise<any> {
    const response = await apiClient.get(`/company/bgv/links/${linkId}/submissions`);
    return response.data;
  }

  static async verifyBgvSubmission(subId: string, reviewStatus: 'Verified' | 'Rejected', rejectionReason?: string): Promise<any> {
    const response = await apiClient.patch(`/company/bgv/submissions/${subId}/verify`, { reviewStatus, rejectionReason });
    return response.data;
  }

  static async deleteBgvSubmission(subId: string): Promise<void> {
    await apiClient.delete(`/company/bgv/submissions/${subId}`);
  }

  static async reRequestBgvFields(linkId: string, dto: { fieldKeys: string[]; reason?: string; extendDays?: number }): Promise<any> {
    const response = await apiClient.post(`/company/bgv/links/${linkId}/re-request`, dto);
    return response.data;
  }

  static async sendBgvLinkEmail(linkId: string): Promise<any> {
    const response = await apiClient.post(`/company/bgv/links/${linkId}/send-email`);
    return response.data;
  }

  static async saveBgvToVault(linkId: string, subId?: string): Promise<any> {
    const response = await apiClient.post(`/company/bgv/links/${linkId}/save-to-vault`, { subId });
    return response.data;
  }
}

export interface AttendanceSession {
  checkIn: string;
  checkOut?: string | null;
  workMinutes?: number;
}

export interface AttendanceBreak {
  id?: string;
  startTime?: string;
  endTime?: string | null;
  duration?: number | null;
  breakStart?: string;
  breakEnd?: string | null;
  durationMinutes?: number;
  reason?: string | null;
}

export interface AttendanceRecord {
  id: string;
  tenantId?: string;
  employeeId?: string;
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: 'Present' | 'Late' | 'HalfDay' | 'Absent' | 'OnLeave' | string;
  currentStatus?: 'CLOCKED_IN' | 'ON_BREAK' | 'SHIFT_ENDED' | 'NOT_CLOCKED_IN' | 'CLOCKED_OUT' | string;
  regularized?: boolean;
  workHours?: number | null;
  overtimeHours?: number | null;
  sessions?: AttendanceSession[];
  breaks?: AttendanceBreak[];
  totalWorkMinutes?: number;
  totalBreakMinutes?: number;
  createdAt?: string;
  employee?: {
    id?: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    email?: string;
    avatar?: string | null;
    department?: { id?: string; name: string } | null;
    designation?: { id?: string; title: string } | null;
    shift?: { id?: string; name: string; startTime: string; endTime: string } | null;
  };
}

export interface AttendanceStats {
  date: string;
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  onBreakToday: number;
  absentToday: number;
  regularizedCount: number;
  punctualityRate: number;
}

export interface TimesheetRecord {
  id: string;
  tenantId: string;
  employeeId: string;
  date: string;
  projectName: string;
  taskSummary: string;
  hoursWorked: number;
  status: 'Submitted' | 'Approved' | 'Rejected' | string;
  notes?: string | null;
  createdAt?: string;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    email?: string;
    avatar?: string | null;
    department?: { id: string; name: string } | null;
    designation?: { id: string; title: string } | null;
  };
}

export interface SmtpConfig {
  id?: string;
  tenantId?: string;
  host: string;
  port: number;
  username: string;
  password?: string;
  encryption: 'TLS' | 'SSL' | 'NONE';
  fromEmail: string;
  fromName: string;
  isVerified?: boolean;
}

export interface EmailTemplate {
  id: string;
  tenantId?: string;
  name: string;
  code: string;
  category: 'ONBOARDING' | 'LEAVE' | 'RECRUITMENT' | 'PAYROLL' | 'GENERAL' | string;
  subject: string;
  body: string;
  placeholders: string[];
  isSystem: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

