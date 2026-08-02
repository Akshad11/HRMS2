import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class PortalService {
  constructor(private readonly db: DatabaseService) {}

  // ─── Profile ─────────────────────────────────────────────────────────────
  async getProfile(userId: string, tenantId: string) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
      },
    });
    if (!user) throw new NotFoundException('User profile not found');

    const employee = await this.db.employee.findFirst({
      where: { email: user.email, tenantId },
      include: {
        department: true,
        designation: true,
        branch: true,
        shift: true,
      },
    });

    const roles = user.userRoles.map((ur) => ur.role.code);
    const permissionsSet = new Set<string>();

    for (const ur of user.userRoles) {
      const rps = await this.db.rolePermission.findMany({
        where: { roleId: ur.roleId },
        include: { permission: true },
      });
      rps.forEach((rp) => permissionsSet.add(rp.permission.code));
    }

    if (employee && (employee as any).department?.permissions) {
      const deptPerms = (employee as any).department.permissions;
      if (Array.isArray(deptPerms)) {
        deptPerms.forEach((p: string) => permissionsSet.add(p));
      }
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        name: employee ? `${employee.firstName} ${employee.lastName}` : user.email.split('@')[0],
        avatar: (user as any).avatar || null,
        roles,
        permissions: Array.from(permissionsSet),
        tenantId: user.tenantId || tenantId,
      },
      employee: employee || {
        id: 'emp-me',
        employeeId: 'EMP-SELF',
        firstName: user.email.split('@')[0],
        lastName: 'User',
        email: user.email,
        joiningDate: new Date().toISOString(),
        status: 'Active',
      },
    };
  }

  async updateProfile(userId: string, tenantId: string, dto: any) {
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User profile not found');

    let employee = await this.db.employee.findFirst({
      where: { email: user.email, tenantId },
    });

    if (!employee && user.id) {
      employee = await this.db.employee.findFirst({
        where: { userId: user.id },
      });
    }

    if (!employee) {
      throw new BadRequestException('No employee record is linked to this user account.');
    }

    const updatedEmployee = await (this.db.employee as any).update({
      where: { id: employee.id },
      data: {
        firstName: dto.firstName !== undefined ? dto.firstName : employee.firstName,
        lastName: dto.lastName !== undefined ? dto.lastName : employee.lastName,
        phone: dto.phone !== undefined ? dto.phone : employee.phone,
        avatar: dto.avatar !== undefined ? dto.avatar : employee.avatar,
      },
    });

    const newFirstName = dto.firstName !== undefined ? dto.firstName : employee.firstName;
    const newLastName = dto.lastName !== undefined ? dto.lastName : employee.lastName;
    const newName = `${newFirstName} ${newLastName}`.trim();

    await (this.db.user as any).update({
      where: { id: user.id },
      data: {
        name: newName,
        ...(dto.avatar !== undefined ? { avatar: dto.avatar } : {}),
      },
    });

    return updatedEmployee;
  }

  // ─── Dashboard Summary ───────────────────────────────────────────────────
  async getDashboard(userId: string, tenantId: string) {
    const todayStr = new Date().toISOString().split('T')[0];
    const profileData = await this.getProfile(userId, tenantId);
    const empId = profileData.employee?.id;

    // Today's attendance
    const todayAttendance: any = empId
      ? await (this.db.attendance as any).findFirst({ where: { employeeId: empId, date: todayStr } })
      : null;

    // Leave Balances
    const userAllocations = empId
      ? await (this.db as any).leaveAllocation.findMany({ where: { employeeId: empId } })
      : [];

    const sickAlloc = userAllocations.find((a: any) => a.leaveType.toLowerCase().includes('sick'))?.allocatedDays ?? 10;
    const casualAlloc = userAllocations.find((a: any) => a.leaveType.toLowerCase().includes('casual'))?.allocatedDays ?? 12;
    const earnedAlloc = userAllocations.find((a: any) => a.leaveType.toLowerCase().includes('earned') || a.leaveType.toLowerCase().includes('paid'))?.allocatedDays ?? 15;

    const approvedLeaves = empId
      ? await this.db.leaveRequest.aggregate({
          where: { employeeId: empId, status: 'Approved' },
          _sum: { daysCount: true },
        })
      : { _sum: { daysCount: 0 } };

    const takenDays = approvedLeaves._sum.daysCount || 0;
    const totalAllocated = sickAlloc + casualAlloc + earnedAlloc;
    const leaveBalance = {
      casual: Math.max(0, casualAlloc - Math.min(casualAlloc, takenDays)),
      sick: sickAlloc,
      earned: earnedAlloc,
      totalRemaining: Math.max(0, totalAllocated - takenDays),
    };

    // Assigned Assets
    const assignedAssets = empId
      ? await this.db.asset.findMany({ where: { assignedToId: empId } })
      : [];

    // Fetch assigned shift details & lunch break time
    let shiftName = 'General Day Shift';
    let shiftHours = '09:00 AM - 06:00 PM';
    let breakDuration = 60;
    let lunchBreakTime = '01:00 PM - 02:00 PM (60 min Lunch Break)';

    if (empId) {
      const empWithShift = await (this.db.employee as any).findUnique({
        where: { id: empId },
        include: { shift: true },
      });
      if (empWithShift?.shift) {
        const s = empWithShift.shift;
        shiftName = s.name;
        shiftHours = `${s.startTime} - ${s.endTime}`;
        breakDuration = s.breakDuration || 60;
        lunchBreakTime = this.calculateLunchBreakWindow(s.startTime, s.endTime, s.breakDuration);
      }
    }

    // Open Helpdesk Tickets
    const helpdeskTickets = await this.db.helpdeskTicket.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Announcements
    const announcements = await this.db.announcement.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Pending Approvals Count
    const pendingApprovalsCount = await this.db.leaveRequest.count({
      where: { tenantId, status: 'Pending' },
    });

    return {
      attendance: {
        clockedIn: todayAttendance?.currentStatus === 'CLOCKED_IN' || todayAttendance?.currentStatus === 'ON_BREAK',
        currentStatus: todayAttendance?.currentStatus || (todayAttendance?.checkIn ? 'CLOCKED_OUT' : 'CLOCKED_OUT'),
        checkIn: todayAttendance?.checkIn || null,
        checkOut: todayAttendance?.checkOut || null,
        status: todayAttendance?.status || 'Not Marked',
        totalWorkMinutes: todayAttendance?.totalWorkMinutes || 0,
        totalBreakMinutes: todayAttendance?.totalBreakMinutes || 0,
        sessions: todayAttendance?.sessions || [],
        breaks: todayAttendance?.breaks || [],
        shiftName,
        shiftHours,
        breakDuration,
        lunchBreakTime,
      },
      leaveBalance,
      assignedAssetsCount: assignedAssets.length,
      recentTickets: helpdeskTickets,
      announcements,
      pendingApprovalsCount,
    };
  }

  calculateLunchBreakWindow(startTime: string, endTime: string, breakMins: number = 60): string {
    const mins = breakMins || 60;
    return `Flexible (Take anytime • ${mins} min allocated)`;
  }

  // ─── Attendance ──────────────────────────────────────────────────────────
  async clockIn(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) throw new BadRequestException('Employee record not linked to user account.');

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const nowTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const nowIso = now.toISOString();

    let attendance: any = await (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
    });

    const newSession = {
      id: `sess-${Date.now()}`,
      checkIn: nowTime,
      checkInIso: nowIso,
      checkOut: null,
      durationMinutes: 0,
    };

    if (attendance) {
      if (attendance.currentStatus === 'CLOCKED_IN') {
        throw new BadRequestException('You are already clocked in.');
      }
      if (attendance.currentStatus === 'ON_BREAK') {
        throw new BadRequestException('You are currently on a break. End break before clocking in.');
      }

      const existingSessions: any[] = Array.isArray(attendance.sessions) ? (attendance.sessions as any[]) : [];
      const updatedSessions = [...existingSessions, newSession];

      attendance = await (this.db.attendance as any).update({
        where: { id: attendance.id },
        data: {
          checkIn: attendance.checkIn || nowTime,
          currentStatus: 'CLOCKED_IN',
          status: 'Present',
          sessions: updatedSessions,
        },
      });
    } else {
      attendance = await (this.db.attendance as any).create({
        data: {
          tenantId,
          employeeId: empId,
          date: todayStr,
          checkIn: nowTime,
          status: 'Present',
          currentStatus: 'CLOCKED_IN',
          regularized: false,
          sessions: [newSession],
          breaks: [],
          totalWorkMinutes: 0,
          totalBreakMinutes: 0,
        },
      });
    }

    return attendance;
  }

  async clockOut(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) throw new BadRequestException('Employee record not linked to user account.');

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const nowTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const nowIso = now.toISOString();

    const attendance: any = await (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
    });

    if (!attendance || (attendance.currentStatus !== 'CLOCKED_IN' && attendance.currentStatus !== 'ON_BREAK')) {
      throw new BadRequestException('Cannot clock out without clocking in first.');
    }

    const existingSessions: any[] = Array.isArray(attendance.sessions) ? (attendance.sessions as any[]) : [];
    let updatedWorkMinutes = attendance.totalWorkMinutes || 0;

    const updatedSessions = existingSessions.map((sess) => {
      if (!sess.checkOut) {
        const startMs = sess.checkInIso ? new Date(sess.checkInIso).getTime() : now.getTime();
        const durationMins = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
        updatedWorkMinutes += durationMins;
        return {
          ...sess,
          checkOut: nowTime,
          checkOutIso: nowIso,
          durationMinutes: durationMins,
        };
      }
      return sess;
    });

    return (this.db.attendance as any).update({
      where: { id: attendance.id },
      data: {
        checkOut: nowTime,
        currentStatus: 'CLOCKED_OUT',
        sessions: updatedSessions,
        totalWorkMinutes: updatedWorkMinutes,
      },
    });
  }

  async startBreak(userId: string, tenantId: string, breakType: 'LUNCH' | 'SHORT_BREAK' = 'LUNCH') {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) throw new BadRequestException('Employee record not linked to user account.');

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const nowTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const nowIso = now.toISOString();

    const attendance: any = await (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
    });

    if (!attendance || attendance.currentStatus !== 'CLOCKED_IN') {
      throw new BadRequestException('You must be actively clocked in to start a break.');
    }

    const newBreak = {
      id: `brk-${Date.now()}`,
      type: breakType,
      breakStart: nowTime,
      breakStartIso: nowIso,
      breakEnd: null,
      durationMinutes: 0,
    };

    const existingBreaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];

    return (this.db.attendance as any).update({
      where: { id: attendance.id },
      data: {
        currentStatus: 'ON_BREAK',
        breaks: [...existingBreaks, newBreak],
      },
    });
  }

  async endBreak(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) throw new BadRequestException('Employee record not linked to user account.');

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const nowTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const attendance: any = await (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
    });

    if (!attendance || attendance.currentStatus !== 'ON_BREAK') {
      throw new BadRequestException('You are not currently on a break.');
    }

    const existingBreaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];
    let updatedBreakMinutes = attendance.totalBreakMinutes || 0;

    const updatedBreaks = existingBreaks.map((brk) => {
      if (!brk.breakEnd) {
        const startMs = brk.breakStartIso ? new Date(brk.breakStartIso).getTime() : now.getTime();
        const durationMins = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
        updatedBreakMinutes += durationMins;
        return {
          ...brk,
          breakEnd: nowTime,
          breakEndIso: now.toISOString(),
          durationMinutes: durationMins,
        };
      }
      return brk;
    });

    return (this.db.attendance as any).update({
      where: { id: attendance.id },
      data: {
        currentStatus: 'CLOCKED_IN',
        breaks: updatedBreaks,
        totalBreakMinutes: updatedBreakMinutes,
      },
    });
  }

  async getAttendanceHistory(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;

    if (!empId) return [];

    return this.db.attendance.findMany({
      where: { employeeId: empId },
      orderBy: { date: 'desc' },
      take: 60,
    });
  }

  // ─── Leave ───────────────────────────────────────────────────────────────
  async applyLeave(userId: string, tenantId: string, dto: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) throw new BadRequestException('Employee record not linked');

    return this.db.leaveRequest.create({
      data: {
        tenantId,
        employeeId: empId,
        leaveType: dto.leaveType || 'Casual',
        startDate: dto.startDate,
        endDate: dto.endDate,
        daysCount: dto.daysCount || 1,
        reason: dto.reason,
        status: 'Pending',
      },
    });
  }

  async getMyLeaveRequests(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;

    if (!empId) return [];

    return this.db.leaveRequest.findMany({
      where: { employeeId: empId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMyLeaveAllocations(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;

    if (!empId) return [];

    // Fetch custom leave allocations configured for this employee
    const allocations = await (this.db as any).leaveAllocation.findMany({
      where: { employeeId: empId },
      orderBy: { createdAt: 'asc' },
    });

    // Fetch all approved leave requests taken by this employee
    const approvedRequests = await this.db.leaveRequest.findMany({
      where: { employeeId: empId, status: 'Approved' },
    });

    // Calculate sum of days taken per leaveType (case insensitive)
    const usedDaysByLeaveType: Record<string, number> = {};
    for (const req of approvedRequests) {
      const typeKey = (req.leaveType || '').trim().toLowerCase();
      usedDaysByLeaveType[typeKey] = (usedDaysByLeaveType[typeKey] || 0) + (req.daysCount || 0);
    }

    if (allocations.length > 0) {
      return allocations.map((alloc: any) => {
        const typeKey = (alloc.leaveType || '').trim().toLowerCase();
        const used = usedDaysByLeaveType[typeKey] ?? alloc.usedDays ?? 0;
        const allocated = alloc.allocatedDays ?? 0;
        return {
          id: alloc.id,
          leaveType: alloc.leaveType,
          allocatedDays: allocated,
          usedDays: used,
          remainingDays: Math.max(0, allocated - used),
        };
      });
    }

    // Default fallback allocations if no custom allocations exist yet
    const defaultTypes = [
      { leaveType: 'Casual Leave', allocatedDays: 12 },
      { leaveType: 'Sick Leave', allocatedDays: 10 },
      { leaveType: 'Earned Leave', allocatedDays: 15 },
    ];

    return defaultTypes.map((def, idx) => {
      const typeKey = def.leaveType.trim().toLowerCase();
      const used = usedDaysByLeaveType[typeKey] ?? 0;
      return {
        id: `default-${idx}`,
        leaveType: def.leaveType,
        allocatedDays: def.allocatedDays,
        usedDays: used,
        remainingDays: Math.max(0, def.allocatedDays - used),
      };
    });
  }

  // ─── Documents & Payslips ────────────────────────────────────────────────
  async getMyDocuments(userId: string, tenantId: string) {
    return this.db.document.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Helpdesk ────────────────────────────────────────────────────────────
  async createTicket(userId: string, tenantId: string, dto: any) {
    return this.db.helpdeskTicket.create({
      data: {
        tenantId,
        ticketNumber: `TICK-${Math.floor(1000 + Math.random() * 9000)}`,
        subject: dto.subject,
        category: dto.category || 'General',
        priority: dto.priority || 'Medium',
        status: 'Open',
      },
    });
  }

  async getMyTickets(userId: string, tenantId: string) {
    return this.db.helpdeskTicket.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Approvals Hub ───────────────────────────────────────────────────────
  async getApprovals(tenantId: string) {
    const pendingLeaves = await this.db.leaveRequest.findMany({
      where: { tenantId, status: 'Pending' },
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });

    const pendingTickets = await this.db.helpdeskTicket.findMany({
      where: { tenantId, status: 'Open' },
      orderBy: { createdAt: 'desc' },
    });

    return {
      leaves: pendingLeaves,
      tickets: pendingTickets,
    };
  }

  async processApproval(id: string, type: 'leave' | 'ticket', status: string, tenantId: string) {
    if (type === 'leave') {
      return this.db.leaveRequest.updateMany({
        where: { id, tenantId },
        data: { status },
      });
    } else if (type === 'ticket') {
      return this.db.helpdeskTicket.updateMany({
        where: { id, tenantId },
        data: { status },
      });
    }
    throw new BadRequestException('Unsupported approval type');
  }

  // ─── Timesheet ────────────────────────────────────────────────────────────
  async getEmployeeTimesheets(userId: string, tenantId: string, monthStr?: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) return { records: [], shift: null };

    const targetMonth = monthStr || new Date().toISOString().substring(0, 7); // YYYY-MM
    const records = await (this.db as any).timesheet.findMany({
      where: {
        tenantId,
        employeeId: empId,
        date: {
          startsWith: targetMonth,
        },
      },
      orderBy: { date: 'asc' },
    });

    const branding = await (this.db as any).tenantBranding.findUnique({ where: { tenantId } });
    let configuredWorkDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    if (branding?.workDays) {
      const parsed = String(branding.workDays).split(',').map((s) => s.trim()).filter(Boolean);
      if (parsed.length > 0) {
        configuredWorkDays = parsed;
      }
    }

    const shift = (profile.employee as any)?.shift;
    const shiftInfo = shift
      ? {
          name: shift.name || 'General Day Shift',
          startTime: shift.startTime || '09:00 AM',
          endTime: shift.endTime || '06:00 PM',
          breakDuration: shift.breakDuration || 60,
          hoursPerDay: 8.0,
          workDays: configuredWorkDays,
        }
      : {
          name: 'General Day Shift',
          startTime: '09:00 AM',
          endTime: '06:00 PM',
          breakDuration: 60,
          hoursPerDay: 8.0,
          workDays: configuredWorkDays,
        };

    return {
      records,
      shift: shiftInfo,
    };
  }

  async submitTimesheet(userId: string, tenantId: string, dto: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) throw new BadRequestException('Employee profile required for timesheet submission.');

    const dateStr = dto.date;
    if (!dateStr) throw new BadRequestException('Timesheet date is required.');

    const existing = await (this.db as any).timesheet.findFirst({
      where: { tenantId, employeeId: empId, date: dateStr },
    });

    const data: any = {
      tenantId,
      employeeId: empId,
      date: dateStr,
      projectName: dto.projectName || 'General Work',
      taskSummary: dto.taskSummary || 'Daily operations & tasks',
      hoursWorked: Number(dto.hoursWorked) || 8.0,
      status: dto.status || 'Submitted',
      notes: dto.notes || '',
    };

    if (existing) {
      return (this.db as any).timesheet.update({
        where: { id: existing.id },
        data,
      });
    }

    return (this.db as any).timesheet.create({ data });
  }
}
