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

  static async getDashboard(): Promise<PortalDashboard> {
    const response = await apiClient.get<PortalDashboard>('/portal/dashboard');
    return response.data;
  }

  static async clockIn(): Promise<any> {
    const response = await apiClient.post('/portal/attendance/clock-in');
    return response.data;
  }

  static async clockOut(): Promise<any> {
    const response = await apiClient.post('/portal/attendance/clock-out');
    return response.data;
  }

  static async startBreak(type: 'LUNCH' | 'SHORT_BREAK' = 'LUNCH'): Promise<any> {
    const response = await apiClient.post('/portal/attendance/break-start', { type });
    return response.data;
  }

  static async endBreak(): Promise<any> {
    const response = await apiClient.post('/portal/attendance/break-end');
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
}
