import { apiClient } from '@/lib/api-client';
import { resolveFileUrl } from '@/lib/file-url';

export interface PortalProfile {
  user: {
    id: string;
    email: string;
    name: string;
    avatar?: string;
    roles: string[];
    permissions: string[];
    tenantId: string;
  };
  employee?: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    joiningDate: string;
    salary?: number;
    status: string;
    department?: { name: string };
    designation?: { title: string };
    branch?: { name: string; city: string };
  };
}

export interface PortalDashboard {
  attendance: {
    id?: string;
    date?: string;
    isOvernight?: boolean;
    clockedIn: boolean;
    currentStatus?: 'CLOCKED_IN' | 'ON_BREAK' | 'CLOCKED_OUT';
    checkIn?: string;
    checkOut?: string;
    status: string;
    shiftName?: string;
    shiftHours?: string;
    breakDuration?: number;
    lunchBreakTime?: string;
    sessions?: any[];
    breaks?: any[];
    totalWorkMinutes?: number;
    totalBreakMinutes?: number;
    netWorkMinutes?: number;
  };
  leaveBalance: {
    casual: number;
    sick: number;
    earned: number;
    totalRemaining: number;
  };
  assignedAssetsCount: number;
  recentTickets: any[];
  announcements: any[];
  pendingApprovalsCount: number;
}

export interface EmployeeLeaveAllocation {
  id: string;
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
  remainingDays: number;
}

export class PortalApiService {
  static async getProfile(): Promise<PortalProfile> {
    const response = await apiClient.get<PortalProfile>('/portal/profile');
    return response.data;
  }

  static async updateProfile(dto: { firstName?: string; lastName?: string; phone?: string; avatar?: string }): Promise<any> {
    const response = await apiClient.put('/portal/profile', dto);
    return response.data;
  }

  private static getClientTimePayload() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const clientDate = `${year}-${month}-${day}`;
    const clientTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return {
      clientTimestamp: now.toISOString(),
      clientDate,
      clientTime,
      timeZone,
    };
  }

  static async getDashboard(): Promise<PortalDashboard> {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const clientDate = `${year}-${month}-${day}`;
    const response = await apiClient.get<PortalDashboard>('/portal/dashboard', {
      params: { clientDate },
    });
    return response.data;
  }

  static async clockIn(geo?: { latitude?: number; longitude?: number }): Promise<any> {
    const payload = { ...this.getClientTimePayload(), ...(geo || {}) };
    const response = await apiClient.post('/portal/attendance/clock-in', payload);
    return response.data;
  }

  static async requestRegularization(dto: { date: string; checkIn?: string; checkOut?: string; reason: string }): Promise<any> {
    const response = await apiClient.post('/portal/attendance/regularize', dto);
    return response.data;
  }

  static async getMyRegularizations(): Promise<any[]> {
    const response = await apiClient.get('/portal/attendance/regularizations');
    return response.data;
  }

  // Phase 4: Employee Payslips, India Tax Declaration & Expense Reimbursements
  static async getMyPayslips(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/payroll/payslips');
    return response.data || [];
  }

  static async getMyTaxDeclaration(): Promise<any> {
    const response = await apiClient.get('/portal/payroll/tax-declaration');
    return response.data;
  }

  static async upsertMyTaxDeclaration(dto: {
    regime: string;
    section80C?: number;
    section80D?: number;
    hraExemption?: number;
    otherDeductions?: number;
  }): Promise<any> {
    const response = await apiClient.put('/portal/payroll/tax-declaration', dto);
    return response.data;
  }

  static async getMyExpenseClaims(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/expenses');
    return response.data || [];
  }

  static async createExpenseClaim(dto: {
    category: string;
    title: string;
    amount: number;
    expenseDate: string;
    notes?: string;
  }): Promise<any> {
    const response = await apiClient.post('/portal/expenses', dto);
    return response.data;
  }

  static async clockOut(): Promise<any> {
    const response = await apiClient.post('/portal/attendance/clock-out', this.getClientTimePayload());
    return response.data;
  }

  static async startBreak(type: 'LUNCH' | 'SHORT_BREAK' = 'LUNCH'): Promise<any> {
    const response = await apiClient.post('/portal/attendance/break-start', {
      type,
      ...this.getClientTimePayload(),
    });
    return response.data;
  }

  static async endBreak(): Promise<any> {
    const response = await apiClient.post('/portal/attendance/break-end', this.getClientTimePayload());
    return response.data;
  }

  static async getAttendanceHistory(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/attendance/history');
    return response.data;
  }

  static async applyLeave(dto: { leaveType: string; startDate: string; endDate: string; daysCount: number; reason: string }): Promise<any> {
    const response = await apiClient.post('/portal/leave/apply', dto);
    return response.data;
  }

  static async getMyLeaveRequests(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/leave/my-requests');
    return response.data;
  }

  static async getMyLeaveAllocations(): Promise<EmployeeLeaveAllocation[]> {
    const response = await apiClient.get<EmployeeLeaveAllocation[]>('/portal/leave/allocations');
    return response.data;
  }

  static async getMyDocuments(params?: {
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: any[]; meta?: any } | any[]> {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    const queryString = query.toString();
    const response = await apiClient.get<any>(`/portal/documents${queryString ? `?${queryString}` : ''}`);
    return response.data;
  }

  static async createDocument(payload: {
    title: string;
    description?: string;
    category?: string;
    fileUrl?: string;
    fileSize?: string;
    visibilityScope?: 'ALL' | 'TARGETED';
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    targetEmployeeIds?: string[];
    targetGroupIds?: string[];
    targetDepartmentIds?: string[];
  }): Promise<any> {
    const response = await apiClient.post('/portal/documents', payload);
    return response.data;
  }

  static async deleteDocument(id: string): Promise<any> {
    const response = await apiClient.delete(`/portal/documents/${id}`);
    return response.data;
  }

  static async downloadDocument(id: string): Promise<{ downloadUrl: string; title: string; fileSize: string }> {
    const response = await apiClient.get<{ downloadUrl: string; title: string; fileSize: string }>(`/portal/documents/${id}/download`);
    return {
      ...response.data,
      downloadUrl: resolveFileUrl(response.data?.downloadUrl),
    };
  }

  static async getDocumentGroups(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/documents/groups');
    return response.data;
  }

  static async createDocumentGroup(payload: {
    name: string;
    description?: string;
    employeeIds?: string[];
  }): Promise<any> {
    const response = await apiClient.post('/portal/documents/groups', payload);
    return response.data;
  }

  static async updateDocumentGroup(
    id: string,
    payload: { name?: string; description?: string; employeeIds?: string[] },
  ): Promise<any> {
    const response = await apiClient.put(`/portal/documents/groups/${id}`, payload);
    return response.data;
  }

  static async archiveDocumentGroup(id: string): Promise<any> {
    const response = await apiClient.delete(`/portal/documents/groups/${id}`);
    return response.data;
  }

  static async getMyAssets(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/assets');
    return response.data;
  }

  static async createTicket(dto: { subject: string; category?: string; priority?: string }): Promise<any> {
    const response = await apiClient.post('/portal/helpdesk/tickets', dto);
    return response.data;
  }

  static async getMyTickets(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/helpdesk/tickets');
    return response.data;
  }

  static async getApprovals(): Promise<{ leaves: any[]; tickets: any[] }> {
    const response = await apiClient.get<{ leaves: any[]; tickets: any[] }>('/portal/approvals');
    return response.data;
  }

  static async processApproval(type: 'leave' | 'ticket', id: string, status: string): Promise<any> {
    const response = await apiClient.put(`/portal/approvals/${type}/${id}`, { status });
    return response.data;
  }

  static async getTimesheets(month?: string): Promise<any> {
    try {
      const response = await apiClient.get<any>('/portal/timesheet', { params: { month } });
      return response.data;
    } catch {
      return { records: [], shift: null };
    }
  }

  static async submitTimesheet(dto: { date: string; projectName: string; taskSummary: string; hoursWorked: number; notes?: string }): Promise<any> {
    const response = await apiClient.post('/portal/timesheet', dto);
    return response.data;
  }

  // ─── Subordinates ──────────────────────────────────────────────────────────
  static async getSubordinatesList(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/subordinates');
    return response.data;
  }

  static async getSubordinateClockins(month?: string, date?: string): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/subordinates/clockins', { params: { month, date } });
    return response.data;
  }

  static async getSubordinateTimesheets(month?: string, date?: string): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/subordinates/timesheets', { params: { month, date } });
    return response.data;
  }

  static async getSubordinateLeaves(status?: string): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/subordinates/leaves', { params: { status } });
    return response.data;
  }

  static async updateSubordinateLeaveStatus(requestId: string, status: string): Promise<any> {
    const response = await apiClient.put('/portal/subordinates/leave-status', { requestId, status });
    return response.data;
  }

  static async updateSubordinateTimesheetStatus(timesheetId: string, status: string): Promise<any> {
    const response = await apiClient.put('/portal/subordinates/timesheet-status', { timesheetId, status });
    return response.data;
  }

  static async getItAssetsOverview(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/it/assets');
    return response.data;
  }

  static async getEmployeeAssetsList(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/it/employees-assets');
    return response.data;
  }

  static async createItAsset(dto: { name: string; category: string; serialNumber: string; status?: string }): Promise<any> {
    const response = await apiClient.post('/portal/it/assets', dto);
    return response.data;
  }

  static async assignItAsset(id: string, assignedToId: string | null): Promise<any> {
    const response = await apiClient.put(`/portal/it/assets/${id}/assign`, { assignedToId });
    return response.data;
  }

  static async getItHelpdeskTickets(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/it/helpdesk');
    return response.data;
  }

  static async updateItHelpdeskStatus(id: string, status: string): Promise<any> {
    const response = await apiClient.put(`/portal/it/helpdesk/${id}/status`, { status });
    return response.data;
  }

  static async executeKillSwitch(email: string): Promise<any> {
    const response = await apiClient.post('/portal/it/sso/kill-switch', { email });
    return response.data;
  }

  // ─── Legal Operations & Document Vault ─────────────────────────────────────
  static async getLegalOverview(): Promise<any> {
    const response = await apiClient.get('/portal/legal/overview');
    return response.data;
  }

  static async getLegalVault(category?: string, search?: string): Promise<any[]> {
    const response = await apiClient.get('/portal/legal/vault', { params: { category, search } });
    return response.data;
  }

  static async addLegalVaultDocument(dto: any): Promise<any> {
    const response = await apiClient.post('/portal/legal/vault', dto);
    return response.data;
  }

  static async deleteLegalVaultDocument(id: string): Promise<any> {
    const response = await apiClient.delete(`/portal/legal/vault/${id}`);
    return response.data;
  }

  static async getLegalTemplates(): Promise<any[]> {
    const response = await apiClient.get('/portal/legal/templates');
    return response.data;
  }

  static async saveLegalTemplate(dto: any): Promise<any> {
    const response = await apiClient.post('/portal/legal/templates', dto);
    return response.data;
  }

  static async deleteLegalTemplate(id: string): Promise<any> {
    const response = await apiClient.delete(`/portal/legal/templates/${id}`);
    return response.data;
  }

  static async generateDocumentFromTemplate(templateId: string, customData: any): Promise<any> {
    const response = await apiClient.post(`/portal/legal/templates/${templateId}/generate`, customData);
    return response.data;
  }

  static async executeLegalWorkflow(actionName: string, details?: any): Promise<any> {
    const response = await apiClient.post('/portal/legal/workflows/execute', { actionName, details });
    return response.data;
  }

  // ─── Email Automation & HTML Email Builder ─────────────────────────────────
  static async getHtmlEmailTemplates(): Promise<any[]> {
    const response = await apiClient.get('/portal/email/templates');
    return response.data;
  }

  static async saveHtmlEmailTemplate(dto: any): Promise<any> {
    const response = await apiClient.post('/portal/email/templates', dto);
    return response.data;
  }

  static async deleteHtmlEmailTemplate(id: string): Promise<any> {
    const response = await apiClient.delete(`/portal/email/templates/${id}`);
    return response.data;
  }

  static async getWorkflowEmailRules(): Promise<any[]> {
    const response = await apiClient.get('/portal/email/workflows');
    return response.data;
  }

  static async saveWorkflowEmailRule(dto: any): Promise<any> {
    const response = await apiClient.post('/portal/email/workflows', dto);
    return response.data;
  }

  static async deleteWorkflowEmailRule(id: string): Promise<any> {
    const response = await apiClient.delete(`/portal/email/workflows/${id}`);
    return response.data;
  }

  static async sendBroadcastEmail(dto: any): Promise<any> {
    const response = await apiClient.post('/portal/email/broadcast', dto);
    return response.data;
  }

  static async getEmailDispatchLogs(): Promise<any[]> {
    const response = await apiClient.get('/portal/email/logs');
    return response.data;
  }
}
