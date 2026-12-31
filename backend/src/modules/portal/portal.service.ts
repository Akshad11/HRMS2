import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../../infrastructure/audit/audit.service';
import { isUuid } from '../../shared/utils/uuid.util';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';

@Injectable()
export class PortalService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditService: AuditService,
  ) {}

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

    // Today's attendance or active overnight shift
    const todayAttendance: any = validEmpId
      ? await this.getActiveOrTodayAttendance(validEmpId, todayStr, new Date())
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
        id: todayAttendance?.id || null,
        date: todayAttendance?.date || todayStr,
        isOvernight: !!(todayAttendance && todayAttendance.date !== todayStr),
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

  // ─── Overnight & Active Attendance Helpers ────────────────────────────────
  private async autoCloseStaleAttendance(attendance: any) {
    try {
      const existingBreaks: any[] = Array.isArray(attendance.breaks) ? attendance.breaks : [];
      const updatedBreaks = existingBreaks.map((b: any) => {
        if (!b.breakEnd) {
          return {
            ...b,
            breakEnd: b.breakStart || 'Auto-closed',
            durationMinutes: b.durationMinutes || 0,
          };
        }
        return b;
      });

      const existingSessions: any[] = Array.isArray(attendance.sessions) ? attendance.sessions : [];
      const updatedSessions = existingSessions.map((s: any) => {
        if (!s.checkOut) {
          return {
            ...s,
            checkOut: 'Auto-closed (Stale)',
            durationMinutes: s.durationMinutes || 480,
          };
        }
        return s;
      });

      const totalWorkMinutes = updatedSessions.reduce((acc: number, s: any) => acc + (s.durationMinutes || 0), 0);
      const totalBreakMinutes = updatedBreaks.reduce((acc: number, b: any) => acc + (b.durationMinutes || 0), 0);

      await (this.db.attendance as any).update({
        where: { id: attendance.id },
        data: {
          currentStatus: 'CLOCKED_OUT',
          checkOut: attendance.checkOut || 'Auto-closed',
          sessions: updatedSessions,
          breaks: updatedBreaks,
          totalWorkMinutes,
          totalBreakMinutes,
        },
      });
    } catch (err: any) {
      console.warn(`[Auto-Close Stale Attendance] Failed to auto-close attendance ${attendance.id}:`, err?.message || err);
    }
  }

  private async getActiveAttendanceRecord(empId: string, referenceDate: Date = new Date()) {
    const nowMs = referenceDate.getTime();
    const MAX_ACTIVE_SHIFT_HOURS = 24;

    const activeRecord: any = await (this.db.attendance as any).findFirst({
      where: {
        employeeId: empId,
        currentStatus: { in: ['CLOCKED_IN', 'ON_BREAK'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!activeRecord) return null;

    const sessions: any[] = Array.isArray(activeRecord.sessions) ? activeRecord.sessions : [];
    const latestSession = sessions[sessions.length - 1];
    const startIso = latestSession?.checkInIso || activeRecord.createdAt;
    const startMs = startIso ? new Date(startIso).getTime() : 0;

    if (startMs > 0 && nowMs - startMs <= MAX_ACTIVE_SHIFT_HOURS * 60 * 60 * 1000) {
      return activeRecord;
    }

    // Auto-close stale shift older than 24h
    await this.autoCloseStaleAttendance(activeRecord);
    return null;
  }

  async getActiveOrTodayAttendance(empId: string, todayStr: string, referenceDate: Date = new Date()) {
    const active = await this.getActiveAttendanceRecord(empId, referenceDate);
    if (active) return active;

    return (this.db.attendance as any).findFirst({
      where: { employeeId: empId, date: todayStr },
      orderBy: { createdAt: 'desc' },
    });
  }

  private haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // ─── Attendance ──────────────────────────────────────────────────────────
  async clockIn(userId: string, tenantId: string, body?: any, ipAddress?: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const checkInLat = typeof body?.latitude === 'number' ? body.latitude : null;
    const checkInLng = typeof body?.longitude === 'number' ? body.longitude : null;
    let geoStatus = 'NO_GEOFENCE';

    const branch: any = (profile.employee as any)?.branch;
    if (branch?.latitude != null && branch?.longitude != null) {
      if (checkInLat != null && checkInLng != null) {
        const dist = this.haversineMeters(checkInLat, checkInLng, branch.latitude, branch.longitude);
        const radius = branch.radiusMeters || 200;
        geoStatus = dist <= radius ? 'INSIDE_GEOFENCE' : 'OUTSIDE_GEOFENCE';
      } else {
        geoStatus = 'LOCATION_UNAVAILABLE';
      }
    }

    const { now, todayStr, nowTime, nowIso } = this.resolveClientTime(body);

    // Guard: Prevent duplicate clock-in if an active shift is already running (< 24h)
    const activeAttendance = await this.getActiveAttendanceRecord(empId, now);
    if (activeAttendance) {
      if (activeAttendance.currentStatus === 'CLOCKED_IN') {
        throw new BadRequestException(
          `You already have an active shift in progress from ${activeAttendance.date} (Clocked in at ${activeAttendance.checkIn}). Please clock out before starting a new shift.`
        );
      }
      if (activeAttendance.currentStatus === 'ON_BREAK') {
        throw new BadRequestException(
          `You are currently on a break in your shift from ${activeAttendance.date}. End your break and clock out before starting a new shift.`
        );
      }
    }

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
          ...(checkInLat != null ? { checkInLat, checkInLng } : {}),
          ...(ipAddress ? { checkInIp: ipAddress } : {}),
          geoStatus,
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
          checkInLat,
          checkInLng,
          checkInIp: ipAddress || null,
          geoStatus,
        },
      });
    }

    return attendance;
  }

  async requestRegularization(
    userId: string,
    tenantId: string,
    dto: { date: string; attendanceId?: string; requestedCheckIn?: string; requestedCheckOut?: string; reason: string },
  ) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');
    if (!dto.date || !dto.reason?.trim()) {
      throw new BadRequestException('Date and reason are required for regularisation.');
    }

    const validTenantId = isUuid(tenantId) ? tenantId : profile.user.tenantId;
    return this.db.regularizationRequest.create({
      data: {
        tenantId: validTenantId,
        employeeId: empId,
        attendanceId: isUuid(dto.attendanceId) ? dto.attendanceId : null,
        date: dto.date,
        requestedCheckIn: dto.requestedCheckIn || null,
        requestedCheckOut: dto.requestedCheckOut || null,
        reason: dto.reason.trim(),
        status: 'Pending',
      },
    });
  }

  async getMyRegularizations(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) return [];
    return this.db.regularizationRequest.findMany({
      where: { employeeId: empId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async clockOut(userId: string, tenantId: string, body?: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const { now, todayStr, nowTime, nowIso } = this.resolveClientTime(body);

    const attendance: any = await this.getActiveOrTodayAttendance(empId, todayStr, now);

    if (!attendance || (attendance.currentStatus !== 'CLOCKED_IN' && attendance.currentStatus !== 'ON_BREAK')) {
      throw new BadRequestException('Cannot clock out without clocking in first.');
    }

    const resolveItemStartTimeMs = (item: any, isBreak = false): number => {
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
      return now.getTime();
    };

    // Auto-close any active break log first if clocking out from break
    const existingBreaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];
    const updatedBreaks = existingBreaks.map((brk) => {
      if (!brk.breakEnd) {
        const startMs = resolveItemStartTimeMs(brk, true);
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
        const startMs = resolveItemStartTimeMs(sess, false);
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

    const totalWorkMinutes = updatedSessions.reduce((acc: number, s: any) => acc + (s.durationMinutes || 0), 0);
    const totalBreakMinutes = updatedBreaks.reduce((acc: number, b: any) => acc + (b.durationMinutes || 0), 0);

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

    const attendance: any = await this.getActiveOrTodayAttendance(empId, todayStr, now);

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

    const attendance: any = await this.getActiveOrTodayAttendance(empId, todayStr, now);

    if (!attendance || attendance.currentStatus !== 'ON_BREAK') {
      throw new BadRequestException('You are not currently on a break.');
    }

    const resolveBreakStartTimeMs = (brk: any): number => {
      const iso = brk.breakStartIso;
      if (iso) {
        const parsed = new Date(iso).getTime();
        if (!isNaN(parsed)) return parsed;
      }
      if (brk.breakStart && attendance.date) {
        const match = brk.breakStart.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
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
      return now.getTime();
    };

    const existingBreaks: any[] = Array.isArray(attendance.breaks) ? (attendance.breaks as any[]) : [];
    const updatedBreaks = existingBreaks.map((brk) => {
      if (!brk.breakEnd) {
        const startMs = resolveBreakStartTimeMs(brk);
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

    const totalBreakMinutes = updatedBreaks.reduce((acc: number, b: any) => acc + (b.durationMinutes || 0), 0);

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

  // ─── Documents & Target Audiences ───────────────────────────────────────
  async getMyDocuments(
    userId: string,
    tenantId: string,
    params?: {
      page?: number;
      limit?: number;
      category?: string;
      status?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const employee = isUuid(userId)
      ? await this.db.employee.findFirst({
          where: {
            OR: [{ userId }, { email: (await this.db.user.findUnique({ where: { id: userId } }))?.email }],
            tenantId,
            status: { not: 'Terminated' },
          },
          include: {
            documentGroupMemberships: {
              include: { group: true },
            },
          },
        })
      : null;

    const empId = employee?.id;
    const empDeptId = employee?.departmentId;
    const groupIds =
      employee?.documentGroupMemberships
        ?.filter((m) => m.group && m.group.status === 'ACTIVE' && !m.group.deletedAt)
        .map((m) => m.groupId) || [];

    const where: any = {
      tenantId,
      deletedAt: null,
    };

    if (params?.category && params.category !== 'ALL' && params.category !== 'All') {
      where.category = { equals: params.category, mode: 'insensitive' };
    }

    if (params?.status) {
      where.status = params.status;
    } else {
      where.status = 'PUBLISHED';
    }

    if (params?.search && params.search.trim()) {
      where.title = { contains: params.search, mode: 'insensitive' };
    }

    const visibilityOrConditions: any[] = [
      { visibilityScope: 'ALL' },
      { uploadedById: userId },
    ];

    if (empId) {
      visibilityOrConditions.push({
        targets: {
          some: {
            targetType: 'EMPLOYEE',
            targetId: empId,
          },
        },
      });
      visibilityOrConditions.push({ employeeId: empId });
    }

    if (groupIds.length > 0) {
      visibilityOrConditions.push({
        targets: {
          some: {
            targetType: 'GROUP',
            targetId: { in: groupIds },
          },
        },
      });
    }

    if (empDeptId) {
      visibilityOrConditions.push({
        targets: {
          some: {
            targetType: 'DEPARTMENT',
            targetId: empDeptId,
          },
        },
      });
    }

    where.OR = visibilityOrConditions;

    const page = Number(params?.page) || 1;
    const limit = Number(params?.limit) || 50;
    const skip = (page - 1) * limit;

    const [total, documents] = await Promise.all([
      this.db.document.count({ where }),
      this.db.document.findMany({
        where,
        include: {
          employee: true,
          uploadedBy: { select: { id: true, email: true } },
          targets: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      data: documents.map((doc) => ({
        ...doc,
        fileUrl: normalizeFileUrl(doc.fileUrl),
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getDocumentById(userId: string, tenantId: string, documentId: string) {
    if (!isUuid(documentId)) {
      throw new NotFoundException('Document not found or unavailable');
    }

    const doc = await this.db.document.findFirst({
      where: { id: documentId, tenantId, deletedAt: null },
      include: {
        employee: true,
        uploadedBy: { select: { id: true, email: true } },
        targets: true,
      },
    });

    if (!doc) {
      throw new NotFoundException('Document not found or unavailable');
    }

    return {
      ...doc,
      fileUrl: normalizeFileUrl(doc.fileUrl),
    };
  }

  async createDocument(
    userId: string,
    tenantId: string,
    dto: {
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
    },
  ) {
    if (!dto.title || !dto.title.trim()) {
      throw new BadRequestException('Document title is required');
    }

    const visibilityScope = dto.visibilityScope || 'ALL';
    const category = dto.category || 'POLICY';
    const status = dto.status || 'PUBLISHED';
    const fileUrl = normalizeFileUrl(dto.fileUrl) || '/downloads/sample-document.pdf';
    const fileSize = dto.fileSize || '1.2 MB';

    const empIds = dto.targetEmployeeIds || [];
    const groupIds = dto.targetGroupIds || [];
    const deptIds = dto.targetDepartmentIds || [];
    const totalTargets = empIds.length + groupIds.length + deptIds.length;

    if (visibilityScope === 'ALL' && totalTargets > 0) {
      throw new BadRequestException('Company-wide documents (ALL) cannot specify explicit audience targets.');
    }

    if (visibilityScope === 'TARGETED' && totalTargets === 0) {
      throw new BadRequestException('TARGETED documents require at least one target employee, group, or department.');
    }

    // Target validation against current tenantId
    if (empIds.length > 0) {
      const validEmps = await this.db.employee.count({
        where: { id: { in: empIds }, tenantId },
      });
      if (validEmps !== empIds.length) {
        throw new BadRequestException('One or more selected target employees do not belong to current tenant');
      }
    }

    if (groupIds.length > 0) {
      const validGroups = await this.db.documentGroup.count({
        where: { id: { in: groupIds }, tenantId, status: 'ACTIVE', deletedAt: null },
      });
      if (validGroups !== groupIds.length) {
        throw new BadRequestException('One or more selected target groups do not exist or are inactive in current tenant');
      }
    }

    if (deptIds.length > 0) {
      const validDepts = await this.db.department.count({
        where: { id: { in: deptIds }, tenantId },
      });
      if (validDepts !== deptIds.length) {
        throw new BadRequestException('One or more selected target departments do not belong to current tenant');
      }
    }

    const doc = await this.db.document.create({
      data: {
        tenantId,
        title: dto.title.trim(),
        description: dto.description,
        category,
        fileUrl,
        fileSize,
        visibilityScope,
        status,
        uploadedById: userId,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
      },
    });

    const targetData: any[] = [];
    Array.from(new Set(empIds)).forEach((eId) => {
      targetData.push({ documentId: doc.id, targetType: 'EMPLOYEE', targetId: eId });
    });
    Array.from(new Set(groupIds)).forEach((gId) => {
      targetData.push({ documentId: doc.id, targetType: 'GROUP', targetId: gId });
    });
    Array.from(new Set(deptIds)).forEach((dId) => {
      targetData.push({ documentId: doc.id, targetType: 'DEPARTMENT', targetId: dId });
    });

    if (targetData.length > 0) {
      await this.db.documentTarget.createMany({
        data: targetData,
      });
    }

    await this.auditService.log({
      tenantId,
      userId,
      action: 'DOCUMENT_CREATED',
      resource: 'document',
      resourceId: doc.id,
      newValues: { title: doc.title, category: doc.category, visibilityScope: doc.visibilityScope, targetCount: targetData.length },
      correlationId: `doc-${doc.id}`,
    });

    return this.db.document.findUnique({
      where: { id: doc.id },
      include: {
        targets: true,
        uploadedBy: { select: { id: true, email: true } },
      },
    });
  }

  async deleteDocument(userId: string, tenantId: string, documentId: string) {
    if (!isUuid(documentId)) {
      throw new NotFoundException('Document not found');
    }

    const doc = await this.db.document.findFirst({
      where: { id: documentId, tenantId, deletedAt: null },
    });
    if (!doc) throw new NotFoundException('Document not found');

    await this.db.document.update({
      where: { id: documentId },
      data: { deletedAt: new Date() },
    });

    await this.auditService.log({
      tenantId,
      userId,
      action: 'DOCUMENT_DELETED',
      resource: 'document',
      resourceId: documentId,
      correlationId: `doc-${documentId}`,
    });

    return { success: true, message: 'Document deleted successfully' };
  }

  // ─── Document Target Groups ──────────────────────────────────────────────
  async getDocumentGroups(tenantId: string) {
    return this.db.documentGroup.findMany({
      where: { tenantId, deletedAt: null },
      include: {
        members: {
          include: {
            employee: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                department: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createDocumentGroup(
    userId: string,
    tenantId: string,
    dto: { name: string; description?: string; employeeIds?: string[] },
  ) {
    if (!dto.name || !dto.name.trim()) {
      throw new BadRequestException('Group name is required');
    }

    const employeeIds = dto.employeeIds || [];
    if (employeeIds.length > 0) {
      const validEmps = await this.db.employee.count({
        where: { id: { in: employeeIds }, tenantId },
      });
      if (validEmps !== employeeIds.length) {
        throw new BadRequestException('One or more selected employees do not belong to current tenant');
      }
    }

    const group = await this.db.documentGroup.create({
      data: {
        tenantId,
        name: dto.name.trim(),
        description: dto.description,
        status: 'ACTIVE',
      },
    });

    if (employeeIds.length > 0) {
      const membersData = Array.from(new Set(employeeIds)).map((eId) => ({
        groupId: group.id,
        employeeId: eId,
      }));
      await this.db.documentGroupMember.createMany({
        data: membersData,
      });
    }

    await this.auditService.log({
      tenantId,
      userId,
      action: 'DOCUMENT_GROUP_CREATED',
      resource: 'document_group',
      resourceId: group.id,
      newValues: { name: group.name, memberCount: employeeIds.length },
      correlationId: `group-${group.id}`,
    });

    return this.db.documentGroup.findUnique({
      where: { id: group.id },
      include: {
        members: { include: { employee: true } },
      },
    });
  }

  async updateDocumentGroup(
    userId: string,
    tenantId: string,
    groupId: string,
    dto: { name?: string; description?: string; employeeIds?: string[] },
  ) {
    const group = await this.db.documentGroup.findFirst({
      where: { id: groupId, tenantId, deletedAt: null },
    });
    if (!group) throw new NotFoundException('Document group not found');

    if (dto.name) {
      await this.db.documentGroup.update({
        where: { id: groupId },
        data: { name: dto.name.trim(), description: dto.description },
      });
    }

    if (dto.employeeIds) {
      const employeeIds = dto.employeeIds;
      if (employeeIds.length > 0) {
        const validEmps = await this.db.employee.count({
          where: { id: { in: employeeIds }, tenantId },
        });
        if (validEmps !== employeeIds.length) {
          throw new BadRequestException('One or more selected employees do not belong to current tenant');
        }
      }

      await this.db.documentGroupMember.deleteMany({
        where: { groupId },
      });

      if (employeeIds.length > 0) {
        const membersData = Array.from(new Set(employeeIds)).map((eId) => ({
          groupId,
          employeeId: eId,
        }));
        await this.db.documentGroupMember.createMany({
          data: membersData,
        });
      }
    }

    await this.auditService.log({
      tenantId,
      userId,
      action: 'DOCUMENT_GROUP_UPDATED',
      resource: 'document_group',
      resourceId: groupId,
      correlationId: `group-${groupId}`,
    });

    return this.db.documentGroup.findUnique({
      where: { id: groupId },
      include: { members: { include: { employee: true } } },
    });
  }

  async archiveDocumentGroup(userId: string, tenantId: string, groupId: string) {
    const group = await this.db.documentGroup.findFirst({
      where: { id: groupId, tenantId, deletedAt: null },
    });
    if (!group) throw new NotFoundException('Document group not found');

    await this.db.documentGroup.update({
      where: { id: groupId },
      data: { status: 'ARCHIVED' },
    });

    await this.auditService.log({
      tenantId,
      userId,
      action: 'DOCUMENT_GROUP_ARCHIVED',
      resource: 'document_group',
      resourceId: groupId,
      correlationId: `group-${groupId}`,
    });

    return { success: true, message: 'Group archived successfully' };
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
        where: { tenantId, managerId: empId, status: { in: ['Active', 'OnLeave'] } },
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
        where: {
          tenantId,
          status: { in: ['Active', 'OnLeave'] },
          ...(empId ? { id: { not: empId } } : {}),
        },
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
        ? await (this.db.attendance as any).findMany({
            where: {
              tenantId,
              employeeId: { in: subIds },
              OR: [
                { date: todayStr },
                { currentStatus: { in: ['CLOCKED_IN', 'ON_BREAK'] } },
              ],
            },
            orderBy: { createdAt: 'desc' },
          })
        : [];

    const attendanceMap = new Map<string, any>(todayAttendances.map((a: any) => [a.employeeId, a]));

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
      const att: any = attendanceMap.get(sub.id);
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

  // ─── Legal Operations, Document Vault & Template Builder ───────────────────
  private legalVaultDocs: Map<string, any[]> = new Map();
  private legalTemplates: Map<string, any[]> = new Map();
  private legalWorkflowLogs: Map<string, any[]> = new Map();

  private getInitialVaultDocs() {
    return [
      {
        id: 'doc-1',
        title: 'Master Employment Contract v2026',
        category: 'Employment Contracts',
        version: 'v2.4',
        confidentiality: 'Strictly Confidential',
        author: 'Chief Legal Counsel',
        updatedAt: '2026-08-10',
        fileSize: '1.4 MB',
        fileType: 'PDF',
        tags: ['Employment', 'Contract', 'Full-time'],
        status: 'Active',
      },
      {
        id: 'doc-2',
        title: 'Corporate Confidentiality & Non-Disclosure Agreement',
        category: 'NDAs & Confidentiality',
        version: 'v3.0',
        confidentiality: 'Strictly Confidential',
        author: 'Legal Operations',
        updatedAt: '2026-08-01',
        fileSize: '850 KB',
        fileType: 'PDF',
        tags: ['NDA', 'Trade Secrets', 'Confidentiality'],
        status: 'Active',
      },
      {
        id: 'doc-3',
        title: 'Intellectual Property Assignment & Patent Disclosure Policy',
        category: 'IP & Patents',
        version: 'v1.8',
        confidentiality: 'Internal Use Only',
        author: 'IP Attorney',
        updatedAt: '2026-07-22',
        fileSize: '2.1 MB',
        fileType: 'PDF',
        tags: ['IP', 'Patents', 'Inventions'],
        status: 'Active',
      },
      {
        id: 'doc-4',
        title: 'GDPR & Global Data Privacy Compliance Audit 2026',
        category: 'Compliance & Privacy',
        version: 'v4.1',
        confidentiality: 'Internal Use Only',
        author: 'Compliance Officer',
        updatedAt: '2026-08-12',
        fileSize: '3.6 MB',
        fileType: 'PDF',
        tags: ['GDPR', 'Privacy', 'Audit'],
        status: 'Verified',
      },
      {
        id: 'doc-5',
        title: 'Employee Dispute & Grievance Resolution Standard Operating Procedure',
        category: 'Grievances & Disciplinary',
        version: 'v1.2',
        confidentiality: 'Strictly Confidential',
        author: 'Head of HR Legal',
        updatedAt: '2026-06-15',
        fileSize: '980 KB',
        fileType: 'PDF',
        tags: ['Grievance', 'Resolution', 'Disciplinary'],
        status: 'Active',
      },
      {
        id: 'doc-6',
        title: 'Global Remote Work & Cybersecurity Policy',
        category: 'Corporate Policies',
        version: 'v2.0',
        confidentiality: 'Public',
        author: 'IT & Legal Committee',
        updatedAt: '2026-05-30',
        fileSize: '1.1 MB',
        fileType: 'PDF',
        tags: ['Policy', 'Remote Work', 'Security'],
        status: 'Active',
      },
    ];
  }

  private getInitialTemplates() {
    return [
      {
        id: 'tpl-1',
        title: 'Standard Executive Employment Contract',
        category: 'Employment Contracts',
        updatedAt: '2026-08-11',
        header: {
          companyName: 'ACME ENTERPRISE CORP',
          logoIcon: 'Scale',
          confidentialityBanner: 'STRICTLY CONFIDENTIAL',
          subheader: 'OFFICE OF CHIEF LEGAL COUNSEL - EMPLOYMENT AGREEMENT',
          alignment: 'center',
        },
        footer: {
          disclaimer: 'This document contains legally binding obligations under employment and labor laws.',
          showPageNumbers: true,
        },
        typography: {
          fontFamily: 'Inter, sans-serif',
          fontSize: '14px',
          lineHeight: '1.6',
        },
        bodyContent: `# EMPLOYMENT AGREEMENT\n\nThis Employment Agreement ("Agreement") is made effective as of {{effective_date}}, by and between **{{company_name}}** ("Company") and **{{employee_name}}** ("Employee").\n\n### 1. Position & Duties\nEmployee shall serve in the capacity of **{{job_title}}** within the **{{department}}** department. Employee agrees to report directly to **{{manager_name}}** starting on **{{start_date}}**.\n\n### 2. Compensation & Benefits\nCompany shall pay Employee an annual gross base salary of **{{salary}}**, payable in accordance with normal payroll schedules.\n\n### 3. Governing Law\nThis Agreement shall be governed by and construed in accordance with corporate labor laws.`,
      },
      {
        id: 'tpl-2',
        title: 'Mutual Non-Disclosure Agreement (NDA)',
        category: 'NDAs & Confidentiality',
        updatedAt: '2026-08-05',
        header: {
          companyName: 'ACME ENTERPRISE CORP',
          logoIcon: 'ShieldAlert',
          confidentialityBanner: 'STRICTLY CONFIDENTIAL',
          subheader: 'CORPORATE NON-DISCLOSURE & TRADE SECRET AGREEMENT',
          alignment: 'center',
        },
        footer: {
          disclaimer: 'Unauthorized distribution or disclosure is strictly prohibited by criminal and civil law.',
          showPageNumbers: true,
        },
        typography: {
          fontFamily: 'Inter, sans-serif',
          fontSize: '14px',
          lineHeight: '1.6',
        },
        bodyContent: `# NON-DISCLOSURE AGREEMENT\n\nThis Agreement is entered into by **{{employee_name}}** ("Recipient") and **{{company_name}}** as of {{effective_date}}.\n\n### 1. Confidential Information\nRecipient agrees that all proprietary software, trade secrets, business strategies, and customer data disclosed during tenure as **{{job_title}}** shall remain strictly confidential.\n\n### 2. Term & Termination\nThe obligations of confidentiality shall survive termination of employment for a period of 5 years.\n\nSigned electronically by: **{{employee_name}}** on {{effective_date}}.`,
      },
      {
        id: 'tpl-3',
        title: 'Intellectual Property & Invention Assignment',
        category: 'IP & Patents',
        updatedAt: '2026-07-28',
        header: {
          companyName: 'ACME ENTERPRISE CORP',
          logoIcon: 'Award',
          confidentialityBanner: 'INTERNAL USE ONLY',
          subheader: 'INTELLECTUAL PROPERTY & PROPRIETARY RIGHTS ASSIGNMENT',
          alignment: 'left',
        },
        footer: {
          disclaimer: 'Property of ACME Enterprise Legal Dept. All rights reserved.',
          showPageNumbers: true,
        },
        typography: {
          fontFamily: 'Inter, sans-serif',
          fontSize: '14px',
          lineHeight: '1.6',
        },
        bodyContent: `# INTELLECTUAL PROPERTY ASSIGNMENT\n\nEmployee **{{employee_name}}**, holding the title **{{job_title}}** at **{{company_name}}**, hereby assigns all right, title, and interest in any inventions, code, designs, or improvements created during employment to Company.\n\nDisclosed on: {{effective_date}}.`,
      },
    ];
  }

  async getLegalOverview(tenantId: string) {
    const key = tenantId || 'default';
    const docs = this.legalVaultDocs.get(key) || this.getInitialVaultDocs();
    const templates = this.legalTemplates.get(key) || this.getInitialTemplates();
    const logs = this.legalWorkflowLogs.get(key) || [];

    return {
      complianceScore: '99.4%',
      activeContractsCount: 142,
      pendingVettingCount: 3,
      totalVaultDocs: docs.length,
      templatesCount: templates.length,
      recentLogsCount: logs.length,
    };
  }

  async getLegalVault(tenantId: string, category?: string, search?: string) {
    const key = tenantId || 'default';
    if (!this.legalVaultDocs.has(key)) {
      this.legalVaultDocs.set(key, this.getInitialVaultDocs());
    }

    let docs = this.legalVaultDocs.get(key) || [];
    if (category && category !== 'All') {
      docs = docs.filter((d) => d.category === category);
    }
    if (search && search.trim()) {
      const q = search.toLowerCase();
      docs = docs.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.author.toLowerCase().includes(q) ||
          (d.tags && d.tags.some((t: string) => t.toLowerCase().includes(q))),
      );
    }
    return docs;
  }

  async addLegalVaultDocument(tenantId: string, dto: any) {
    const key = tenantId || 'default';
    if (!this.legalVaultDocs.has(key)) {
      this.legalVaultDocs.set(key, this.getInitialVaultDocs());
    }
    const docs = this.legalVaultDocs.get(key) || [];
    const newDoc = {
      id: `doc-${Date.now()}`,
      title: dto.title || 'Untitled Document',
      category: dto.category || 'Corporate Policies',
      version: dto.version || 'v1.0',
      confidentiality: dto.confidentiality || 'Strictly Confidential',
      author: dto.author || 'Legal Operations',
      updatedAt: new Date().toISOString().split('T')[0],
      fileSize: dto.fileSize || '1.2 MB',
      fileType: dto.fileType || 'PDF',
      tags: dto.tags || ['Legal', dto.category || 'General'],
      status: dto.status || 'Active',
      content: dto.content || null,
    };
    docs.unshift(newDoc);
    this.legalVaultDocs.set(key, docs);
    return newDoc;
  }

  async deleteLegalVaultDocument(tenantId: string, id: string) {
    const key = tenantId || 'default';
    if (!this.legalVaultDocs.has(key)) {
      this.legalVaultDocs.set(key, this.getInitialVaultDocs());
    }
    const docs = this.legalVaultDocs.get(key) || [];
    const filtered = docs.filter((d) => d.id !== id);
    this.legalVaultDocs.set(key, filtered);
    return { success: true, message: 'Document deleted from Vault' };
  }

  async getLegalTemplates(tenantId: string) {
    const key = tenantId || 'default';
    if (!this.legalTemplates.has(key)) {
      this.legalTemplates.set(key, this.getInitialTemplates());
    }
    return this.legalTemplates.get(key) || [];
  }

  async saveLegalTemplate(tenantId: string, dto: any) {
    const key = tenantId || 'default';
    if (!this.legalTemplates.has(key)) {
      this.legalTemplates.set(key, this.getInitialTemplates());
    }
    const templates = this.legalTemplates.get(key) || [];

    if (dto.id) {
      const idx = templates.findIndex((t) => t.id === dto.id);
      if (idx !== -1) {
        templates[idx] = {
          ...templates[idx],
          ...dto,
          updatedAt: new Date().toISOString().split('T')[0],
        };
        this.legalTemplates.set(key, templates);
        return templates[idx];
      }
    }

    const newTpl = {
      id: `tpl-${Date.now()}`,
      title: dto.title || 'New Legal Template',
      category: dto.category || 'Employment Contracts',
      updatedAt: new Date().toISOString().split('T')[0],
      header: dto.header || {
        companyName: 'ACME ENTERPRISE CORP',
        logoIcon: 'Scale',
        confidentialityBanner: 'STRICTLY CONFIDENTIAL',
        subheader: 'OFFICE OF CHIEF LEGAL COUNSEL',
        alignment: 'center',
      },
      footer: dto.footer || {
        disclaimer: 'This document contains confidential and legally binding obligations.',
        showPageNumbers: true,
      },
      typography: dto.typography || {
        fontFamily: 'Inter, sans-serif',
        fontSize: '14px',
        lineHeight: '1.6',
      },
      bodyContent: dto.bodyContent || '# AGREEMENT TEMPLATE\n\nEnter agreement terms here...',
    };
    templates.unshift(newTpl);
    this.legalTemplates.set(key, templates);
    return newTpl;
  }

  async deleteLegalTemplate(tenantId: string, id: string) {
    const key = tenantId || 'default';
    if (!this.legalTemplates.has(key)) {
      this.legalTemplates.set(key, this.getInitialTemplates());
    }
    const templates = this.legalTemplates.get(key) || [];
    const filtered = templates.filter((t) => t.id !== id);
    this.legalTemplates.set(key, filtered);
    return { success: true, message: 'Template deleted' };
  }

  async generateDocumentFromTemplate(tenantId: string, templateId: string, customData: any) {
    const templates = await this.getLegalTemplates(tenantId);
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) throw new NotFoundException('Document Template not found');

    const values = {
      employee_name: customData.employee_name || 'Alex Morgan',
      job_title: customData.job_title || 'Senior Software Engineer',
      department: customData.department || 'Engineering',
      salary: customData.salary || '$140,000 USD / annum',
      effective_date: customData.effective_date || new Date().toISOString().split('T')[0],
      company_name: customData.company_name || 'ACME Enterprise Corp',
      manager_name: customData.manager_name || 'Sarah Jenkins (VP of Eng)',
      start_date: customData.start_date || '2026-09-01',
    };

    let renderedBody = tpl.bodyContent;
    Object.entries(values).forEach(([token, val]) => {
      const reg = new RegExp(`{{\\s*${token}\\s*}}`, 'g');
      renderedBody = renderedBody.replace(reg, val);
    });

    const docTitle = `${tpl.title} - ${values.employee_name}`;
    const generatedDoc = await this.addLegalVaultDocument(tenantId, {
      title: docTitle,
      category: tpl.category,
      version: 'v1.0 (Generated)',
      confidentiality: tpl.header?.confidentialityBanner || 'Strictly Confidential',
      author: 'Legal Template Builder Engine',
      fileSize: '1.8 MB',
      fileType: 'PDF',
      tags: ['Generated', tpl.category],
      content: renderedBody,
    });

    return {
      success: true,
      document: generatedDoc,
      renderedText: renderedBody,
    };
  }

  async executeLegalWorkflow(tenantId: string, dto: { actionName: string; details?: any }) {
    const key = tenantId || 'default';
    if (!this.legalWorkflowLogs.has(key)) {
      this.legalWorkflowLogs.set(key, []);
    }
    const logs = this.legalWorkflowLogs.get(key) || [];
    const newLog = {
      id: `log-${Date.now()}`,
      actionName: dto.actionName,
      details: dto.details || {},
      timestamp: new Date().toISOString(),
      status: 'Enforced',
    };
    logs.unshift(newLog);
    this.legalWorkflowLogs.set(key, logs);

    // Auto-trigger workflow emails if a matching rule exists
    this.triggerWorkflowEmail(tenantId, dto.actionName, dto.details);

    return newLog;
  }

  // ─── Email Automation System & HTML Template Builder ──────────────────────
  private htmlEmailTemplates: Map<string, any[]> = new Map();
  private workflowEmailRules: Map<string, any[]> = new Map();
  private emailDispatchLogs: Map<string, any[]> = new Map();

  private getInitialHtmlTemplates() {
    return [
      {
        id: 'em-tpl-1',
        title: 'Legal Agreement Execution Alert',
        subject: '🔒 Legal Notification: {{workflow_action}} Completed for {{employee_name}}',
        category: 'Legal Notifications',
        brandColor: '#e11d48',
        updatedAt: '2026-08-12',
        htmlContent: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
  <div style="background: linear-gradient(135deg, #4c0519 0%, #0f172a 100%); padding: 32px; text-align: center; border-bottom: 1px solid #881337;">
    <div style="display: inline-block; background-color: rgba(225, 29, 72, 0.2); color: #fda4af; font-size: 11px; font-weight: bold; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">Legal & Compliance Suite</div>
    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">Agreement Execution Confirmation</h1>
    <p style="margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1;">Official notification sent to Legal Counsel & HR Team</p>
  </div>
  <div style="padding: 32px;">
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">Hello Team,</p>
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">Please be advised that <strong>{{employee_name}}</strong> ({{department}}) has successfully completed the legal action: <strong>{{workflow_action}}</strong> on <strong>{{effective_date}}</strong>.</p>
    
    <div style="background-color: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 16px; margin: 20px 0; font-family: monospace; font-size: 12px; color: #94a3b8;">
      <div style="margin-bottom: 6px;"><strong style="color: #ffffff;">Action:</strong> {{workflow_action}}</div>
      <div style="margin-bottom: 6px;"><strong style="color: #ffffff;">User / Email:</strong> {{employee_name}}</div>
      <div style="margin-bottom: 6px;"><strong style="color: #ffffff;">Company / Tenant:</strong> {{company_name}}</div>
      <div><strong style="color: #ffffff;">Audit Status:</strong> Enforced & Vaulted</div>
    </div>
    
    <div style="text-align: center; margin: 28px 0;">
      <a href="{{action_url}}" style="background-color: #e11d48; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: bold; padding: 12px 28px; border-radius: 10px; display: inline-block;">Inspect Document Vault</a>
    </div>
    <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #1e293b; padding-top: 16px;">This is an automated system notification from HRMS2 Legal Engine. Confidentiality restrictions apply.</p>
  </div>
</div>`,
      },
      {
        id: 'em-tpl-2',
        title: 'Tenant Admin Policy Update Broadcast',
        subject: '📢 Policy Broadcast: {{company_name}} Important Updates',
        category: 'Company Announcements',
        brandColor: '#2563eb',
        updatedAt: '2026-08-08',
        htmlContent: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
  <div style="background: linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%); padding: 32px; text-align: center; border-bottom: 1px solid #1d4ed8;">
    <div style="display: inline-block; background-color: rgba(37, 99, 235, 0.2); color: #93c5fd; font-size: 11px; font-weight: bold; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">Corporate Announcement</div>
    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">Important Policy Update</h1>
    <p style="margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1;">Issued by Tenant Admin for {{company_name}}</p>
  </div>
  <div style="padding: 32px;">
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">Dear {{employee_name}},</p>
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">We are writing to inform all employees in <strong>{{department}}</strong> of updated corporate guidelines effective as of <strong>{{effective_date}}</strong>.</p>
    
    <div style="background-color: #1e293b; border-left: 4px solid #2563eb; border-radius: 4px; padding: 16px; margin: 20px 0; font-size: 13px; color: #cbd5e1;">
      Please review the attached policy documentation in your Employee Portal and confirm receipt before the compliance deadline.
    </div>

    <div style="text-align: center; margin: 28px 0;">
      <a href="{{action_url}}" style="background-color: #2563eb; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: bold; padding: 12px 28px; border-radius: 10px; display: inline-block;">Open Employee Portal</a>
    </div>
  </div>
</div>`,
      },
      {
        id: 'em-tpl-3',
        title: 'Mandatory Compliance Action Notice',
        subject: '⚠️ ACTION REQUIRED: Mandatory Compliance Review for {{employee_name}}',
        category: 'Compliance Alerts',
        brandColor: '#d97706',
        updatedAt: '2026-08-01',
        htmlContent: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
  <div style="background: linear-gradient(135deg, #78350f 0%, #0f172a 100%); padding: 32px; text-align: center; border-bottom: 1px solid #b45309;">
    <div style="display: inline-block; background-color: rgba(217, 119, 6, 0.2); color: #fde68a; font-size: 11px; font-weight: bold; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">Mandatory Action</div>
    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">Compliance Action Required</h1>
  </div>
  <div style="padding: 32px;">
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">Hello {{employee_name}},</p>
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">Your annual compliance verification is now due. Please sign into HRMS2 to review and sign off on your required compliance items.</p>
  </div>
</div>`,
      },
    ];
  }

  private getInitialWorkflowRules() {
    return [
      {
        id: 'rule-1',
        eventName: 'NDA Digital Sign-off',
        templateId: 'em-tpl-1',
        recipients: ['HR Team', 'Legal Counsel'],
        enabled: true,
      },
      {
        id: 'rule-2',
        eventName: 'Contract Review Request',
        templateId: 'em-tpl-1',
        recipients: ['Legal Counsel'],
        enabled: true,
      },
      {
        id: 'rule-3',
        eventName: 'Confidential Grievance Record',
        templateId: 'em-tpl-3',
        recipients: ['HR Team', 'Tenant Admin'],
        enabled: true,
      },
    ];
  }

  async getHtmlEmailTemplates(tenantId: string) {
    const key = tenantId || 'default';
    if (!this.htmlEmailTemplates.has(key)) {
      this.htmlEmailTemplates.set(key, this.getInitialHtmlTemplates());
    }
    return this.htmlEmailTemplates.get(key) || [];
  }

  async saveHtmlEmailTemplate(tenantId: string, dto: any) {
    const key = tenantId || 'default';
    if (!this.htmlEmailTemplates.has(key)) {
      this.htmlEmailTemplates.set(key, this.getInitialHtmlTemplates());
    }
    const templates = this.htmlEmailTemplates.get(key) || [];

    if (dto.id) {
      const idx = templates.findIndex((t) => t.id === dto.id);
      if (idx !== -1) {
        templates[idx] = {
          ...templates[idx],
          ...dto,
          updatedAt: new Date().toISOString().split('T')[0],
        };
        this.htmlEmailTemplates.set(key, templates);
        return templates[idx];
      }
    }

    const newTpl = {
      id: `em-tpl-${Date.now()}`,
      title: dto.title || 'Custom HTML Email Template',
      subject: dto.subject || 'Important HR & Legal Notification',
      category: dto.category || 'General Notifications',
      brandColor: dto.brandColor || '#e11d48',
      updatedAt: new Date().toISOString().split('T')[0],
      htmlContent: dto.htmlContent || '<div><h1>Notification Title</h1><p>Email content goes here...</p></div>',
    };
    templates.unshift(newTpl);
    this.htmlEmailTemplates.set(key, templates);
    return newTpl;
  }

  async deleteHtmlEmailTemplate(tenantId: string, id: string) {
    const key = tenantId || 'default';
    if (!this.htmlEmailTemplates.has(key)) {
      this.htmlEmailTemplates.set(key, this.getInitialHtmlTemplates());
    }
    const templates = this.htmlEmailTemplates.get(key) || [];
    const filtered = templates.filter((t) => t.id !== id);
    this.htmlEmailTemplates.set(key, filtered);
    return { success: true, message: 'HTML Email Template deleted' };
  }

  async getWorkflowEmailRules(tenantId: string) {
    const key = tenantId || 'default';
    if (!this.workflowEmailRules.has(key)) {
      this.workflowEmailRules.set(key, this.getInitialWorkflowRules());
    }
    return this.workflowEmailRules.get(key) || [];
  }

  async saveWorkflowEmailRule(tenantId: string, dto: any) {
    const key = tenantId || 'default';
    if (!this.workflowEmailRules.has(key)) {
      this.workflowEmailRules.set(key, this.getInitialWorkflowRules());
    }
    const rules = this.workflowEmailRules.get(key) || [];

    if (dto.id) {
      const idx = rules.findIndex((r) => r.id === dto.id);
      if (idx !== -1) {
        rules[idx] = { ...rules[idx], ...dto };
        this.workflowEmailRules.set(key, rules);
        return rules[idx];
      }
    }

    const newRule = {
      id: `rule-${Date.now()}`,
      eventName: dto.eventName || 'NDA Digital Sign-off',
      templateId: dto.templateId || 'em-tpl-1',
      recipients: dto.recipients || ['HR Team', 'Legal Counsel'],
      enabled: dto.enabled !== undefined ? dto.enabled : true,
    };
    rules.unshift(newRule);
    this.workflowEmailRules.set(key, rules);
    return newRule;
  }

  async deleteWorkflowEmailRule(tenantId: string, id: string) {
    const key = tenantId || 'default';
    if (!this.workflowEmailRules.has(key)) {
      this.workflowEmailRules.set(key, this.getInitialWorkflowRules());
    }
    const rules = this.workflowEmailRules.get(key) || [];
    const filtered = rules.filter((r) => r.id !== id);
    this.workflowEmailRules.set(key, filtered);
    return { success: true, message: 'Workflow rule removed' };
  }

  async sendBroadcastEmail(tenantId: string, dto: { subject: string; targetGroup: string; templateId?: string; selectedDepartment?: string; customHtml?: string }) {
    const key = tenantId || 'default';
    if (!this.emailDispatchLogs.has(key)) {
      this.emailDispatchLogs.set(key, []);
    }
    const logs = this.emailDispatchLogs.get(key) || [];

    let recipientCount = 142;
    if (dto.targetGroup === 'Department' && dto.selectedDepartment) {
      recipientCount = 38;
    } else if (dto.targetGroup === 'HR & Legal Only') {
      recipientCount = 12;
    }

    const newLog = {
      id: `dispatch-${Date.now()}`,
      subject: dto.subject || 'Broadcast Notice',
      targetGroup: dto.targetGroup || 'All Employees',
      department: dto.selectedDepartment || 'All',
      recipientsCount: recipientCount,
      timestamp: new Date().toISOString(),
      status: 'Delivered',
      triggerType: 'Manual Broadcast',
    };
    logs.unshift(newLog);
    this.emailDispatchLogs.set(key, logs);

    return {
      success: true,
      message: `Broadcast successfully dispatched to ${recipientCount} recipients.`,
      log: newLog,
    };
  }

  async getEmailDispatchLogs(tenantId: string) {
    const key = tenantId || 'default';
    if (!this.emailDispatchLogs.has(key)) {
      this.emailDispatchLogs.set(key, [
        {
          id: 'dispatch-seed-1',
          subject: '🔒 Legal Notification: NDA Digital Sign-off Completed for Alex Morgan',
          targetGroup: 'HR Team, Legal Counsel',
          recipientsCount: 4,
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          status: 'Delivered',
          triggerType: 'Automated Workflow',
        },
      ]);
    }
    return this.emailDispatchLogs.get(key) || [];
  }

  private async triggerWorkflowEmail(tenantId: string, actionName: string, details?: any) {
    const rules = await this.getWorkflowEmailRules(tenantId);
    const matchedRule = rules.find((r) => r.enabled && r.eventName === actionName);
    if (!matchedRule) return;

    const templates = await this.getHtmlEmailTemplates(tenantId);
    const tpl = templates.find((t) => t.id === matchedRule.templateId) || templates[0];

    const recipientsStr = matchedRule.recipients.join(', ');
    await this.sendBroadcastEmail(tenantId, {
      subject: (tpl.subject || `Automated Notice: ${actionName}`).replace('{{workflow_action}}', actionName).replace('{{employee_name}}', details?.signature || 'Employee'),
      targetGroup: recipientsStr,
      templateId: tpl.id,
    });
  }

  // ─── Payroll, India Tax Declaration & Expense Reimbursements ─────────────
  async getMyPayslips(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) return [];

    return this.db.payslip.findMany({
      where: { tenantId, employeeId: empId },
      orderBy: { createdAt: 'desc' },
      take: 24,
    });
  }

  async getMyTaxDeclaration(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) return null;

    return this.db.taxDeclaration.upsert({
      where: {
        employeeId_financialYear: {
          employeeId: empId,
          financialYear: '2026-27',
        },
      },
      update: {},
      create: {
        tenantId,
        employeeId: empId,
        financialYear: '2026-27',
        regime: 'New Regime',
      },
    });
  }

  async upsertMyTaxDeclaration(userId: string, tenantId: string, dto: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');

    const regime = dto.regime === 'Old Regime' ? 'Old Regime' : 'New Regime';
    return this.db.taxDeclaration.upsert({
      where: {
        employeeId_financialYear: {
          employeeId: empId,
          financialYear: dto.financialYear || '2026-27',
        },
      },
      update: {
        regime,
        section80C: Math.max(0, Number(dto.section80C || 0)),
        section80D: Math.max(0, Number(dto.section80D || 0)),
        hraExemption: Math.max(0, Number(dto.hraExemption || 0)),
        otherDeductions: Math.max(0, Number(dto.otherDeductions || 0)),
        proofStatus: 'Declared',
      },
      create: {
        tenantId,
        employeeId: empId,
        financialYear: dto.financialYear || '2026-27',
        regime,
        section80C: Math.max(0, Number(dto.section80C || 0)),
        section80D: Math.max(0, Number(dto.section80D || 0)),
        hraExemption: Math.max(0, Number(dto.hraExemption || 0)),
        otherDeductions: Math.max(0, Number(dto.otherDeductions || 0)),
        proofStatus: 'Declared',
      },
    });
  }

  async getMyExpenseClaims(userId: string, tenantId: string) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) return [];

    return this.db.expenseClaim.findMany({
      where: { tenantId, employeeId: empId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createExpenseClaim(userId: string, tenantId: string, dto: any) {
    const profile = await this.getProfile(userId, tenantId);
    const empId = profile.employee?.id;
    if (!isUuid(empId)) throw new BadRequestException('No valid employee record is linked to this user account.');
    if (!dto?.title || !dto?.amount || Number(dto.amount) <= 0) {
      throw new BadRequestException('Valid expense title and positive amount are required.');
    }

    return this.db.expenseClaim.create({
      data: {
        tenantId,
        employeeId: empId,
        category: dto.category || 'Travel',
        title: dto.title,
        amount: Number(dto.amount),
        expenseDate: dto.expenseDate || new Date().toISOString().split('T')[0],
        receiptUrl: dto.receiptUrl || null,
        notes: dto.notes || null,
        status: 'Pending',
      },
    });
  }
}


