import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { isUuid } from '../../shared/utils/uuid.util';

@Injectable()
export class PortalService {
  constructor(private readonly db: DatabaseService) {}

  // ─── Profile ─────────────────────────────────────────────────────────────
  async getProfile(userId: string, tenantId: string) {
    const user = isUuid(userId)
      ? await this.db.user.findUnique({
          where: { id: userId },
          include: {
            userRoles: { include: { role: true } },
          },
        })
      : null;

    if (!user) throw new NotFoundException('User profile not found');

    let employee = isUuid(tenantId)
      ? await this.db.employee.findFirst({
          where: {
            OR: [
              { email: { equals: user.email, mode: 'insensitive' } },
              { userId: user.id },
            ],
            tenantId,
          },
          include: {
            department: true,
            designation: true,
            branch: true,
            shift: true,
          },
        })
      : null;

    if (!employee) {
      employee = await this.db.employee.findFirst({
        where: {
          OR: [
            { email: { equals: user.email, mode: 'insensitive' } },
            { userId: user.id },
          ],
        },
        include: {
          department: true,
          designation: true,
          branch: true,
          shift: true,
        },
      });
    }

    const roles = user.userRoles ? user.userRoles.map((ur) => ur.role.code) : [];
    const permissionsSet = new Set<string>();

    if (user.userRoles) {
      for (const ur of user.userRoles) {
        const rps = await this.db.rolePermission.findMany({
          where: { roleId: ur.roleId },
          include: { permission: true },
        });
        rps.forEach((rp) => permissionsSet.add(rp.permission.code));
      }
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
        avatar: (user as any).avatar || (employee as any)?.avatar || null,
        roles,
        permissions: Array.from(permissionsSet),
        tenantId: user.tenantId || (employee as any)?.tenantId || (isUuid(tenantId) ? tenantId : null),
      },
      employee: employee || {
        id: null,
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
      where: {
        OR: [
          { email: { equals: user.email, mode: 'insensitive' } },
          ...(user.id ? [{ userId: user.id }] : []),
        ],
      },
    });

    if (!employee) {
      throw new BadRequestException('No employee record is linked to this user account.');
    }

    const newEmail = dto.email && dto.email.trim() ? dto.email.trim().toLowerCase() : null;

    const updatedEmployee = await (this.db.employee as any).update({
      where: { id: employee.id },
      data: {
        firstName: dto.firstName !== undefined ? dto.firstName : employee.firstName,
        lastName: dto.lastName !== undefined ? dto.lastName : employee.lastName,
        phone: dto.phone !== undefined ? dto.phone : employee.phone,
        avatar: dto.avatar !== undefined ? dto.avatar : employee.avatar,
        ...(newEmail ? { email: newEmail } : {}),
      },
    });

    if (newEmail && newEmail !== user.email.trim().toLowerCase()) {
      await this.db.user.update({
        where: { id: user.id },
        data: { email: newEmail },
      }).catch((err) => {
        console.warn(`[Sync User Email] Failed to update user ${user.id}:`, err.message);
      });
    }

    return updatedEmployee;
  }

  private resolveClientTime(body?: {
    clientTimestamp?: string;
    clientTime?: string;
    clientDate?: string;
    timeZone?: string;
  }) {
    const now = body?.clientTimestamp ? new Date(body.clientTimestamp) : new Date();
    const timeZone = body?.timeZone || 'Asia/Kolkata';

    let todayStr = body?.clientDate;
    if (!todayStr) {
      try {
        todayStr = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
      } catch {
        todayStr = now.toISOString().split('T')[0];
      }
    }

    let nowTime = body?.clientTime;
    if (!nowTime) {
      try {
        nowTime = now.toLocaleTimeString('en-US', { timeZone, hour: '2-digit', minute: '2-digit' });
      } catch {
        nowTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      }
    }

    const nowIso = now.toISOString();

    return { now, todayStr, nowTime, nowIso };
  }

  // ─── Dashboard Summary ───────────────────────────────────────────────────
  async getDashboard(userId: string, tenantId: string, clientDate?: string) {
    const todayStr = clientDate || new Date().toISOString().split('T')[0];
    const profileData = await this.getProfile(userId, tenantId);
    const empId = profileData.employee?.id;
    const validEmpId = isUuid(empId) ? empId : null;
    const validTenantId = isUuid(tenantId) ? tenantId : isUuid(profileData.user.tenantId) ? profileData.user.tenantId : null;

    // Today's attendance
    const todayAttendance: any = validEmpId
      ? await (this.db.attendance as any).findFirst({ where: { employeeId: validEmpId, date: todayStr } })
      : null;

    // Leave Balances
    const userAllocations = validEmpId
      ? await (this.db as any).leaveAllocation.findMany({ where: { employeeId: validEmpId } })
      : [];

    const sickAlloc = userAllocations.find((a: any) => a.leaveType.toLowerCase().includes('sick'))?.allocatedDays ?? 10;
    const casualAlloc = userAllocations.find((a: any) => a.leaveType.toLowerCase().includes('casual'))?.allocatedDays ?? 12;
    const earnedAlloc = userAllocations.find((a: any) => a.leaveType.toLowerCase().includes('earned') || a.leaveType.toLowerCase().includes('paid'))?.allocatedDays ?? 15;

    const approvedLeaves = validEmpId
      ? await this.db.leaveRequest.aggregate({
          where: { employeeId: validEmpId, status: 'Approved' },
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
    const assignedAssets = validEmpId
      ? await this.db.asset.findMany({ where: { assignedToId: validEmpId } })
      : [];

    // Fetch assigned shift details & lunch break time
    let shiftName = 'General Day Shift';
    let shiftHours = '09:00 AM - 06:00 PM';
    let breakDuration = 60;
    let lunchBreakTime = '01:00 PM - 02:00 PM (60 min Lunch Break)';

    if (validEmpId) {
      const empWithShift = await (this.db.employee as any).findUnique({
        where: { id: validEmpId },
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
      where: validTenantId ? { tenantId: validTenantId } : {},
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Announcements
    const announcements = await this.db.announcement.findMany({
      where: validTenantId ? { tenantId: validTenantId } : {},
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Pending Approvals Count
    const pendingApprovalsCount = await this.db.leaveRequest.count({
      where: validTenantId ? { tenantId: validTenantId, status: 'Pending' } : { status: 'Pending' },
    });

    const attendanceStats = this.calculateAttendanceStats(todayAttendance);

    return {
      profile: profileData,
      attendance: {
        clockedIn: todayAttendance?.currentStatus === 'CLOCKED_IN' || todayAttendance?.currentStatus === 'ON_BREAK',
        currentStatus: todayAttendance?.currentStatus || (todayAttendance?.checkIn ? 'CLOCKED_OUT' : 'CLOCKED_OUT'),
        checkIn: todayAttendance?.checkIn || null,
        checkOut: todayAttendance?.checkOut || null,
        status: todayAttendance?.status || 'Not Marked',
        totalWorkMinutes: attendanceStats.totalWorkMinutes,
        totalBreakMinutes: attendanceStats.totalBreakMinutes,
        netWorkMinutes: attendanceStats.netWorkMinutes,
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

  public calculateAttendanceStats(attendance: any, referenceDate: Date = new Date()) {
    if (!attendance) {
      return { totalWorkMinutes: 0, totalBreakMinutes: 0, netWorkMinutes: 0 };
    }

    const sessions: any[] = Array.isArray(attendance.sessions) ? (attendance.sessions as any[]) : [];
    const breaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];

    const nowMs = referenceDate.getTime();

    const getStartTimeMs = (item: any, isBreak = false): number | null => {
      const iso = isBreak ? item.breakStartIso : item.checkInIso;
      if (iso) {
        const parsed = new Date(iso).getTime();
        if (!isNaN(parsed)) return parsed;
      }
      const timeStr = isBreak ? item.breakStart : item.checkIn;
      if (timeStr && attendance.date) {
        const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
        if (match) {
          let hours = parseInt(match[1], 10);
          const minutes = parseInt(match[2], 10);
          const modifier = match[3]?.toUpperCase();
          if (modifier === 'PM' && hours < 12) hours += 12;
          if (modifier === 'AM' && hours === 12) hours = 0;
          const d = new Date(`${attendance.date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`);
          if (!isNaN(d.getTime())) return d.getTime();
        }
      }
      return null;
    };

    let totalWorkMinutes = 0;
    for (const sess of sessions) {
      if (sess.checkOut || (sess.durationMinutes && sess.durationMinutes > 0)) {
        totalWorkMinutes += sess.durationMinutes || 0;
      } else {
        const startMs = getStartTimeMs(sess, false);
        if (startMs && nowMs > startMs) {
          totalWorkMinutes += Math.floor((nowMs - startMs) / 60000);
        }
      }
    }

    let totalBreakMinutes = 0;
    for (const brk of breaks) {
      if (brk.breakEnd || (brk.durationMinutes && brk.durationMinutes > 0)) {
        totalBreakMinutes += brk.durationMinutes || 0;
      } else {
        const startMs = getStartTimeMs(brk, true);
        if (startMs && nowMs > startMs) {
          totalBreakMinutes += Math.floor((nowMs - startMs) / 60000);
        }
      }
    }

    const netWorkMinutes = Math.max(0, totalWorkMinutes - totalBreakMinutes);

    return {
      totalWorkMinutes,
      totalBreakMinutes,
      netWorkMinutes,
    };
  }

  private calculateLunchBreakWindow(startTime?: string, endTime?: string, breakDurationMinutes: number = 60): string {
    const parseTimeToMinutes = (timeStr?: string): number | null => {
      if (!timeStr) return null;
      const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (!match) return null;
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const modifier = match[3]?.toUpperCase();

      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;

      return hours * 60 + minutes;
    };

    const formatMinutesToTime = (totalMinutes: number): string => {
      let normalized = Math.floor(totalMinutes) % (24 * 60);
      if (normalized < 0) normalized += 24 * 60;
      let hours = Math.floor(normalized / 60);
      const minutes = normalized % 60;
      const modifier = hours >= 12 ? 'PM' : 'AM';
      if (hours === 0) hours = 12;
      else if (hours > 12) hours -= 12;
      const hh = String(hours).padStart(2, '0');
      const mm = String(minutes).padStart(2, '0');
      return `${hh}:${mm} ${modifier}`;
    };

    const startMins = parseTimeToMinutes(startTime) ?? 9 * 60; // Default 09:00 AM
    let endMins = parseTimeToMinutes(endTime) ?? 18 * 60; // Default 06:00 PM
    if (endMins <= startMins) endMins += 24 * 60; // Overnight shift support

    const duration = breakDurationMinutes || 60;
    const shiftMidpoint = startMins + (endMins - startMins) / 2;
    const breakStartMins = shiftMidpoint - duration / 2;
    const breakEndMins = shiftMidpoint + duration / 2;

    const formattedStart = formatMinutesToTime(breakStartMins);
    const formattedEnd = formatMinutesToTime(breakEndMins);

    return `${formattedStart} - ${formattedEnd} (${duration} min Lunch Break)`;
  }

  // ─── Attendance ──────────────────────────────────────────────────────────
  async clockIn(userId: string, tenantId: string, body?: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const { now, todayStr, nowTime, nowIso } = this.resolveClientTime(body);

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
      const validTenantId = isUuid(tenantId) ? tenantId : isUuid(profile.user.tenantId) ? profile.user.tenantId : null;
      if (!validTenantId) throw new BadRequestException('Tenant isolation ID is missing or invalid.');

      attendance = await (this.db.attendance as any).create({
        data: {
          tenantId: validTenantId,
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

  async clockOut(userId: string, tenantId: string, body?: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const { now, todayStr, nowTime, nowIso } = this.resolveClientTime(body);

    const attendance: any = await (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
    });

    if (!attendance || (attendance.currentStatus !== 'CLOCKED_IN' && attendance.currentStatus !== 'ON_BREAK')) {
      throw new BadRequestException('Cannot clock out without clocking in first.');
    }

    // Auto-close any active break log first if clocking out from break
    const existingBreaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];
    const updatedBreaks = existingBreaks.map((brk) => {
      if (!brk.breakEnd) {
        const startMs = brk.breakStartIso ? new Date(brk.breakStartIso).getTime() : now.getTime();
        const durationMins = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
        return {
          ...brk,
          breakEnd: nowTime,
          breakEndIso: nowIso,
          durationMinutes: durationMins,
        };
      }
      return brk;
    });

    // Close active session log
    const existingSessions: any[] = Array.isArray(attendance.sessions) ? (attendance.sessions as any[]) : [];
    const updatedSessions = existingSessions.map((sess) => {
      if (!sess.checkOut) {
        const startMs = sess.checkInIso ? new Date(sess.checkInIso).getTime() : now.getTime();
        const durationMins = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
        return {
          ...sess,
          checkOut: nowTime,
          checkOutIso: nowIso,
          durationMinutes: durationMins,
        };
      }
      return sess;
    });

    const totalWorkMinutes = updatedSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
    const totalBreakMinutes = updatedBreaks.reduce((acc, b) => acc + (b.durationMinutes || 0), 0);

    return (this.db.attendance as any).update({
      where: { id: attendance.id },
      data: {
        checkOut: nowTime,
        currentStatus: 'CLOCKED_OUT',
        sessions: updatedSessions,
        breaks: updatedBreaks,
        totalWorkMinutes,
        totalBreakMinutes,
      },
    });
  }

  async startBreak(userId: string, tenantId: string, breakType: 'LUNCH' | 'SHORT_BREAK' = 'LUNCH', body?: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const { now, todayStr, nowTime, nowIso } = this.resolveClientTime(body);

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

  async endBreak(userId: string, tenantId: string, body?: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const { now, todayStr, nowTime, nowIso } = this.resolveClientTime(body);

    const attendance: any = await (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
    });

    if (!attendance || attendance.currentStatus !== 'ON_BREAK') {
      throw new BadRequestException('You are not currently on a break.');
    }

    const existingBreaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];
    const updatedBreaks = existingBreaks.map((brk) => {
      if (!brk.breakEnd) {
        const startMs = brk.breakStartIso ? new Date(brk.breakStartIso).getTime() : now.getTime();
        const durationMins = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
        return {
          ...brk,
          breakEnd: nowTime,
          breakEndIso: nowIso,
          durationMinutes: durationMins,
        };
      }
      return brk;
    });

    const totalBreakMinutes = updatedBreaks.reduce((acc, b) => acc + (b.durationMinutes || 0), 0);

    return (this.db.attendance as any).update({
      where: { id: attendance.id },
      data: {
        currentStatus: 'CLOCKED_IN',
        breaks: updatedBreaks,
        totalBreakMinutes,
      },
    });
  }

  async getAttendanceHistory(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;

    if (!isUuid(empId)) return [];

    const records = await this.db.attendance.findMany({
      where: { employeeId: empId },
      orderBy: { date: 'desc' },
      take: 60,
    });

    return records.map((rec: any) => {
      const stats = this.calculateAttendanceStats(rec);
      return {
        ...rec,
        totalWorkMinutes: stats.totalWorkMinutes,
        totalBreakMinutes: stats.totalBreakMinutes,
        netWorkMinutes: stats.netWorkMinutes,
      };
    });
  }

  // ─── Leave ───────────────────────────────────────────────────────────────
  async applyLeave(userId: string, tenantId: string, dto: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const validTenantId = isUuid(tenantId) ? tenantId : isUuid(profile.user.tenantId) ? profile.user.tenantId : null;
    if (!validTenantId) throw new BadRequestException('Tenant isolation ID is missing or invalid.');

    return this.db.leaveRequest.create({
      data: {
        tenantId: validTenantId,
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

    if (!isUuid(empId)) return [];

    return this.db.leaveRequest.findMany({
      where: { employeeId: empId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMyLeaveAllocations(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;

    if (!isUuid(empId)) {
      const defaultTypes = [
        { leaveType: 'Casual Leave', allocatedDays: 12 },
        { leaveType: 'Sick Leave', allocatedDays: 10 },
        { leaveType: 'Earned Leave', allocatedDays: 15 },
      ];
      return defaultTypes.map((def, idx) => ({
        id: `default-${idx}`,
        leaveType: def.leaveType,
        allocatedDays: def.allocatedDays,
        usedDays: 0,
        remainingDays: def.allocatedDays,
      }));
    }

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

  // ─── Documents & Assets ────────────────────────────────────────────────
  async getMyDocuments(userId: string, tenantId: string) {
    return this.db.document.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMyAssets(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!empId) return [];

    return this.db.asset.findMany({
      where: {
        tenantId,
        assignedToId: empId,
      },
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
      include: { employee: { include: { manager: true } } },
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

  // ─── Subordinates Management ──────────────────────────────────────────────
  private async getSubordinateEmployees(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;

    const isManagerOrAdmin =
      profile.user.permissions?.some((p) =>
        ['*', 'admin.full_access', 'hr.manage', 'scope.all', 'employees.view_all'].includes(
          p.replace(/^tenant\./, '')
        )
      ) ||
      profile.user.roles?.includes('Super Admin') ||
      profile.user.roles?.includes('Tenant Admin');

    if (empId) {
      const directSubordinates = await this.db.employee.findMany({
        where: { tenantId, managerId: empId },
        include: {
          department: true,
          designation: true,
          branch: true,
          shift: true,
        },
      });

      if (directSubordinates.length > 0) {
        return { managerEmpId: empId, subordinates: directSubordinates };
      }
    }

    if (isManagerOrAdmin) {
      const allSubordinates = await this.db.employee.findMany({
        where: { tenantId, ...(empId ? { id: { not: empId } } : {}) },
        include: {
          department: true,
          designation: true,
          branch: true,
          shift: true,
        },
        take: 50,
      });
      return { managerEmpId: empId || null, subordinates: allSubordinates };
    }

    return { managerEmpId: empId || null, subordinates: [] };
  }

  async getSubordinatesList(userId: string, tenantId: string) {
    const { subordinates } = await this.getSubordinateEmployees(userId, tenantId);
    const subIds = subordinates.map((s) => s.id);

    const todayStr = new Date().toISOString().substring(0, 10);
    const todayAttendances =
      subIds.length > 0
        ? await this.db.attendance.findMany({
            where: { tenantId, employeeId: { in: subIds }, date: todayStr },
          })
        : [];

    const attendanceMap = new Map(todayAttendances.map((a) => [a.employeeId, a]));

    const pendingLeaves =
      subIds.length > 0
        ? await this.db.leaveRequest.findMany({
            where: { tenantId, employeeId: { in: subIds }, status: 'Pending' },
          })
        : [];

    const pendingLeaveCountMap = new Map<string, number>();
    pendingLeaves.forEach((l) => {
      pendingLeaveCountMap.set(l.employeeId, (pendingLeaveCountMap.get(l.employeeId) || 0) + 1);
    });

    return subordinates.map((sub) => {
      const att = attendanceMap.get(sub.id);
      return {
        id: sub.id,
        employeeId: sub.employeeId,
        firstName: sub.firstName,
        lastName: sub.lastName,
        name: `${sub.firstName} ${sub.lastName}`,
        email: sub.email,
        phone: sub.phone,
        joiningDate: sub.joiningDate,
        status: sub.status,
        department: sub.department ? sub.department.name : 'Unassigned',
        designation: sub.designation ? sub.designation.title : 'Staff',
        branch: sub.branch ? sub.branch.name : 'Headquarters',
        avatar: sub.avatar || null,
        todayAttendance: att
          ? {
              checkIn: att.checkIn,
              checkOut: att.checkOut,
              status: att.status,
              totalWorkMinutes: att.totalWorkMinutes || 0,
            }
          : null,
        pendingLeavesCount: pendingLeaveCountMap.get(sub.id) || 0,
      };
    });
  }

  async getSubordinateClockins(userId: string, tenantId: string, monthStr?: string, dateStr?: string) {
    const { subordinates } = await this.getSubordinateEmployees(userId, tenantId);
    const subIds = subordinates.map((s) => s.id);
    if (subIds.length === 0) return [];

    const subMap = new Map(subordinates.map((s) => [s.id, s]));
    const targetFilter: any = { tenantId, employeeId: { in: subIds } };

    if (dateStr) {
      targetFilter.date = dateStr;
    } else if (monthStr) {
      targetFilter.date = { startsWith: monthStr };
    }

    const records = await this.db.attendance.findMany({
      where: targetFilter,
      orderBy: { date: 'desc' },
      take: 200,
    });

    return records.map((att) => {
      const sub = subMap.get(att.employeeId);
      return {
        ...att,
        employeeName: sub ? `${sub.firstName} ${sub.lastName}` : 'Employee',
        employeeIdCode: sub?.employeeId || 'EMP',
        department: sub?.department?.name || 'Department',
        designation: sub?.designation?.title || 'Staff',
        avatar: sub?.avatar || null,
      };
    });
  }

  async getSubordinateTimesheets(userId: string, tenantId: string, monthStr?: string, dateStr?: string) {
    const { subordinates } = await this.getSubordinateEmployees(userId, tenantId);
    const subIds = subordinates.map((s) => s.id);
    if (subIds.length === 0) return [];

    const subMap = new Map(subordinates.map((s) => [s.id, s]));
    const targetFilter: any = { tenantId, employeeId: { in: subIds } };

    if (dateStr) {
      targetFilter.date = dateStr;
    } else if (monthStr) {
      targetFilter.date = { startsWith: monthStr };
    }

    const records = await (this.db as any).timesheet.findMany({
      where: targetFilter,
      orderBy: { date: 'desc' },
      take: 200,
    });

    return records.map((t: any) => {
      const sub = subMap.get(t.employeeId);
      return {
        ...t,
        employeeName: sub ? `${sub.firstName} ${sub.lastName}` : 'Employee',
        employeeIdCode: sub?.employeeId || 'EMP',
        department: sub?.department?.name || 'Department',
        designation: sub?.designation?.title || 'Staff',
        avatar: sub?.avatar || null,
      };
    });
  }

  async getSubordinateLeaves(userId: string, tenantId: string, statusFilter?: string) {
    const { subordinates } = await this.getSubordinateEmployees(userId, tenantId);
    const subIds = subordinates.map((s) => s.id);
    if (subIds.length === 0) return [];

    const subMap = new Map(subordinates.map((s) => [s.id, s]));
    const whereClause: any = {
      tenantId,
      employeeId: { in: subIds },
    };
    if (statusFilter && statusFilter !== 'All') {
      whereClause.status = statusFilter;
    }

    const records = await this.db.leaveRequest.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return records.map((l) => {
      const sub = subMap.get(l.employeeId);
      return {
        ...l,
        employeeName: sub ? `${sub.firstName} ${sub.lastName}` : 'Employee',
        employeeIdCode: sub?.employeeId || 'EMP',
        department: sub?.department?.name || 'Department',
        designation: sub?.designation?.title || 'Staff',
        avatar: sub?.avatar || null,
      };
    });
  }

  async updateSubordinateLeaveStatus(userId: string, tenantId: string, requestId: string, status: string) {
    return this.db.leaveRequest.updateMany({
      where: { id: requestId, tenantId },
      data: { status },
    });
  }

  async updateSubordinateTimesheetStatus(userId: string, tenantId: string, timesheetId: string, status: string) {
    return (this.db as any).timesheet.updateMany({
      where: { id: timesheetId, tenantId },
      data: { status },
    });
  }

  async getItAssetsOverview(tenantId: string) {
    const assets = await (this.db as any).asset.findMany({
      where: { tenantId },
      include: { assignedTo: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return assets;
  }

  async getEmployeeAssetsList(tenantId: string) {
    const employees = await this.db.employee.findMany({
      where: { tenantId },
      include: {
        department: true,
        designation: true,
        assets: true,
      },
      orderBy: { firstName: 'asc' },
      take: 200,
    });
    return employees;
  }

  async createItAsset(tenantId: string, dto: { name: string; category: string; serialNumber: string; status?: string; assignedToId?: string }) {
    return this.db.asset.create({
      data: {
        tenantId,
        name: dto.name,
        category: dto.category,
        serialNumber: dto.serialNumber,
        status: dto.status || 'Available',
        assignedToId: dto.assignedToId || null,
      },
    });
  }

  async assignItAsset(tenantId: string, assetId: string, assignedToId: string | null) {
    return this.db.asset.update({
      where: { id: assetId },
      data: {
        assignedToId,
        status: assignedToId ? 'Assigned' : 'Available',
      },
    });
  }

  async getItHelpdeskTickets(tenantId: string) {
    return this.db.helpdeskTicket.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateItHelpdeskStatus(tenantId: string, ticketId: string, status: string) {
    return this.db.helpdeskTicket.update({
      where: { id: ticketId },
      data: { status },
    });
  }

  async executeKillSwitch(tenantId: string, email: string) {
    const user = await this.db.user.findFirst({
      where: { email: { equals: email.trim().toLowerCase(), mode: 'insensitive' } },
    });
    if (user) {
      await this.db.user.update({
        where: { id: user.id },
        data: { isActive: false },
      });

      // Also mark their assigned assets as available in inventory
      const emp = await this.db.employee.findFirst({ where: { userId: user.id } });
      if (emp) {
        await this.db.asset.updateMany({
          where: { assignedToId: emp.id },
          data: { status: 'Available', assignedToId: null },
        });
      }
    }
    return { success: true, message: `Emergency session kill-switch executed for ${email}` };
  }
}
