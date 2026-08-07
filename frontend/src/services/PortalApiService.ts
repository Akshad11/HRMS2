import { apiClient } from '@/lib/api-client';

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
    clockedIn: boolean;
    checkIn?: string;
    checkOut?: string;
    status: string;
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

  static async clockIn(): Promise<any> {
    const response = await apiClient.post('/portal/attendance/clock-in', this.getClientTimePayload());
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

  static async getMyDocuments(): Promise<any[]> {
    const response = await apiClient.get<any[]>('/portal/documents');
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
}
