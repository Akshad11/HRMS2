import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { EncryptionService } from '../../infrastructure/encryption/encryption.service';
import { STORAGE_PROVIDER_TOKEN } from '../../infrastructure/storage/storage-provider.factory';
import { StorageInterface } from '../../infrastructure/storage/storage.interface';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as nodemailer from 'nodemailer';
import { isUuid } from '../../shared/utils/uuid.util';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';
import { buildSimplePdfBuffer } from '../../shared/utils/pdf-generator.util';

@Injectable()
export class CompanyService {
  constructor(
    private readonly prisma: DatabaseService,
    private readonly encryptionService: EncryptionService,
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storageProvider: StorageInterface,
  ) { }

  private async getValidTenantId(tenantIdInput?: string, allowFallback = false): Promise<string | null> {
    if (tenantIdInput && tenantIdInput.trim()) {
      const cleanInput = tenantIdInput.trim();
      if (isUuid(cleanInput)) {
        return cleanInput;
      }
      const tenantBySlug = await this.prisma.tenant.findFirst({
        where: {
          OR: [{ slug: cleanInput }, { id: cleanInput }],
        },
      });
      if (tenantBySlug && isUuid(tenantBySlug.id)) {
        return tenantBySlug.id;
      }
    }

    if (allowFallback) {
      const firstTenant = await this.prisma.tenant.findFirst();
      if (firstTenant && isUuid(firstTenant.id)) {
        return firstTenant.id;
      }
    }
    return null;
  }

  private async ensureInTenant<T>(
    delegate: { findFirst: (args: any) => Promise<T | null> },
    id: string,
    tenantId: string,
    label: string,
  ): Promise<T> {
    const record = await delegate.findFirst({ where: { id, tenantId } });
    if (!record) {
      throw new NotFoundException(`${label} with ID ${id} not found.`);
    }
    return record;
  }

  // ─── 1. Dashboard & Stats ──────────────────────────────────────────────────
  async getDashboardStats(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) {
      return {
        totalEmployees: 0,
        presentToday: 0,
        lateToday: 0,
        onLeaveToday: 0,
        openJobs: 0,
        pendingApprovals: 0,
        attendanceRate: 100,
      };
    }

    const totalEmployees = await this.prisma.employee.count({ where: { tenantId, status: 'Active' } });
    const todayStr = new Date().toISOString().split('T')[0];
    const presentToday = await this.prisma.attendance.count({
      where: { tenantId, date: todayStr, status: { in: ['Present', 'Late'] } },
    });
    const lateToday = await this.prisma.attendance.count({
      where: { tenantId, date: todayStr, status: 'Late' },
    });
    const onLeaveToday = await this.prisma.leaveRequest.count({
      where: {
        tenantId,
        status: 'Approved',
        startDate: { lte: todayStr },
        endDate: { gte: todayStr },
      },
    });
    const openJobs = await this.prisma.jobOpening.count({ where: { tenantId, status: 'Open' } });
    const pendingApprovals = await this.prisma.leaveRequest.count({ where: { tenantId, status: 'Pending' } });

    // Real 5-day attendance trend
    const dayDates: { dateStr: string; day: string }[] = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dayDates.push({
        dateStr: d.toISOString().split('T')[0],
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      });
    }
    const recentAttendances = await this.prisma.attendance.findMany({
      where: { tenantId, date: { in: dayDates.map((x) => x.dateStr) } },
      select: { date: true, status: true },
    });
    const attendanceTrend = dayDates.map(({ dateStr, day }) => {
      const dayRows = recentAttendances.filter((a) => a.date === dateStr);
      return {
        day,
        present: dayRows.filter((a) => a.status === 'Present').length,
        late: dayRows.filter((a) => a.status === 'Late').length,
      };
    });

    // Real 6-month headcount growth
    const allEmps = await this.prisma.employee.findMany({
      where: { tenantId, status: 'Active' },
      select: { joiningDate: true },
    });
    const headcountGrowth: { month: string; count: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const label = endOfMonth.toLocaleString('en-US', { month: 'short' });
      const count = allEmps.filter((e) => new Date(e.joiningDate) <= endOfMonth).length;
      headcountGrowth.push({ month: label, count });
    }

    // Real pending leave requests & recent joiners
    const [recentPendingLeaves, recentJoiners] = await Promise.all([
      this.prisma.leaveRequest.findMany({
        where: { tenantId, status: 'Pending' },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
      this.prisma.employee.findMany({
        where: { tenantId, status: 'Active' },
        include: { department: { select: { name: true } } },
        orderBy: { joiningDate: 'desc' },
        take: 4,
      }),
    ]);

    return {
      totalEmployees,
      presentToday,
      lateToday,
      onLeaveToday,
      openJobs,
      pendingApprovals,
      attendanceRate: totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 100,
      attendanceTrend,
      headcountGrowth,
      recentPendingLeaves,
      recentJoiners,
    };
  }

  private buildPagination(page?: number | string, limit?: number | string, defaultLimit = 500) {
    const parsedLimit = limit ? Math.min(500, Math.max(1, Number(limit))) : defaultLimit;
    const parsedPage = page ? Math.max(1, Number(page)) : 1;
    return {
      take: parsedLimit,
      skip: (parsedPage - 1) * parsedLimit,
    };
  }

  // ─── 2. Employees ─────────────────────────────────────────────────────────
  async getEmployees(tenantIdInput: string, status?: string, page?: number | string, limit?: number | string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];

    const todayStr = new Date().toISOString().split('T')[0];
    const whereClause: any = { tenantId };
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    const { take, skip } = this.buildPagination(page, limit);
    const query: any = {
      where: whereClause,
      include: {
        department: true,
        designation: true,
        branch: true,
        shift: true,
        attendances: {
          where: { date: todayStr },
          take: 1,
        },
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    };
    const employees = await (this.prisma.employee as any).findMany(query);
    return employees.map((emp: any) => {
      const todayAtt = emp.attendances && emp.attendances[0];
      let clockStatus = 'NOT_CLOCKED_IN';
      if (todayAtt) {
        clockStatus = todayAtt.currentStatus || (todayAtt.checkIn ? (todayAtt.checkOut ? 'CLOCKED_OUT' : 'CLOCKED_IN') : 'NOT_CLOCKED_IN');
      }

      const { panEncrypted: _pe, bankAccountEncrypted: _be, ...safeEmp } = emp;
      return {
        ...safeEmp,
        todayAttendance: {
          currentStatus: clockStatus,
          checkIn: todayAtt?.checkIn || null,
          checkOut: todayAtt?.checkOut || null,
          status: todayAtt?.status || 'Not Marked',
        },
      };
    });
  }

  async createEmployee(tenantIdInput: string, dto: any) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) {
      throw new BadRequestException('Valid tenant context is required.');
    }

    // 1. Create or find User account for login credentials
    let userId = dto.userId;
    if (!userId && dto.email) {
      let user = await this.prisma.user.findFirst({ where: { email: dto.email, tenantId } });
      if (!user) {
        const rawPassword = dto.password || 'User@123';
        const passwordHash = await bcrypt.hash(rawPassword, 10);
        user = await this.prisma.user.create({
          data: {
            tenantId,
            email: dto.email,
            passwordHash,
            isActive: true,
          },
        });
      }
      userId = user.id;
    }

    let finalEmployeeId = dto.employeeId;
    if (!finalEmployeeId) {
      finalEmployeeId = await this.generateEmployeeCode(tenantId, dto.departmentId, dto.joiningDate);
    }

    const data: any = {
      tenantId,
      userId: isUuid(userId) ? userId : null,
      employeeId: finalEmployeeId,
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : new Date(),
      departmentId: isUuid(dto.departmentId) ? dto.departmentId : null,
      designationId: isUuid(dto.designationId) ? dto.designationId : null,
      branchId: isUuid(dto.branchId) ? dto.branchId : null,
      managerId: isUuid(dto.managerId) ? dto.managerId : null,
      salary: (dto.salary !== undefined && dto.salary !== null && !isNaN(parseFloat(dto.salary))) ? parseFloat(dto.salary) : 0,
      status: dto.status || 'Active',
    };
    const include: any = {
      department: true,
      designation: true,
      branch: true,
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeId: true,
        },
      },
    };
    return (this.prisma.employee as any).create({ data, include });
  }

  formatEmployeeIdPattern(
    pattern: string,
    data: { yy: string; yyyy: string; deptCode: string; desigCode: string; counter: number }
  ): string {
    let result = pattern || '{YY}{DEPT}{NNNN}';
    result = result.replace(/\{YY\}/g, data.yy);
    result = result.replace(/\{YYYY\}/g, data.yyyy);
    result = result.replace(/\{DEPT\}/g, data.deptCode);
    result = result.replace(/\{DESIG\}/g, data.desigCode);

    result = result.replace(/\{N+\}/g, (match) => {
      const numDigits = match.length - 2;
      return String(data.counter).padStart(numDigits, '0');
    });

    return result;
  }

  async resetEmployeePassword(tenantIdInput: string, employeeId: string, newPassword: string) {
    if (!newPassword || newPassword.trim().length < 6) {
      throw new BadRequestException('New password must be at least 6 characters.');
    }
    if (!isUuid(employeeId)) {
      throw new NotFoundException('Invalid employee ID format.');
    }

    const tenantId = await this.getValidTenantId(tenantIdInput);
    const whereClause: any = { id: employeeId };
    if (tenantId) whereClause.tenantId = tenantId;

    const employee = await (this.prisma.employee as any).findFirst({
      where: whereClause,
    });

    if (!employee) {
      throw new NotFoundException('Employee record not found.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    if (employee.userId) {
      await this.prisma.user.update({
        where: { id: employee.userId },
        data: { passwordHash },
      });
    } else {
      let user = await this.prisma.user.findFirst({ where: { email: employee.email, tenantId } });
      if (user) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { passwordHash },
        });
        await (this.prisma.employee as any).update({
          where: { id: employee.id },
          data: { userId: user.id },
        });
      } else {
        user = await this.prisma.user.create({
          data: {
            tenantId,
            email: employee.email,
            passwordHash,
            isActive: true,
          },
        });
        await (this.prisma.employee as any).update({
          where: { id: employee.id },
          data: { userId: user.id },
        });
      }
    }

    return { message: 'Password updated successfully' };
  }

  async getEmployeeById(tenantIdInput: string, id: string) {
    if (!isUuid(id)) {
      return null;
    }
    const tenantId = await this.getValidTenantId(tenantIdInput);
    const whereClause: any = { id };
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    const query: any = {
      where: whereClause,
      include: {
        department: true,
        designation: true,
        branch: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
        assets: true,
        documents: true,
        attendances: {
          orderBy: { date: 'desc' },
          take: 5,
        },
        leaveRequests: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    };
    return (this.prisma.employee as any).findFirst(query);
  }

  async updateEmployee(tenantId: string, id: string, dto: any) {
    const existingEmployee = await this.prisma.employee.findFirst({
      where: { id, tenantId },
    });

    if (!existingEmployee) {
      throw new NotFoundException(`Employee with ID ${id} not found.`);
    }

    const isExiting = dto.status === 'Terminated' || dto.status === 'Relieved';
    const updateData: any = {
      ...(dto.firstName && { firstName: dto.firstName }),
      ...(dto.lastName && { lastName: dto.lastName }),
      ...(dto.email && { email: dto.email }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.departmentId !== undefined && { departmentId: isUuid(dto.departmentId) ? dto.departmentId : null }),
      ...(dto.designationId !== undefined && { designationId: isUuid(dto.designationId) ? dto.designationId : null }),
      ...(dto.branchId !== undefined && { branchId: isUuid(dto.branchId) ? dto.branchId : null }),
      ...(dto.managerId !== undefined && { managerId: isUuid(dto.managerId) ? dto.managerId : null }),
      ...(dto.salary !== undefined && { salary: (dto.salary === null || isNaN(parseFloat(dto.salary))) ? 0 : parseFloat(dto.salary) }),
      ...(dto.status && { status: dto.status }),
      ...(dto.exitReason !== undefined && { exitReason: dto.exitReason }),
      ...(dto.noticePeriodDays !== undefined && { noticePeriodDays: Number(dto.noticePeriodDays) || null }),
      ...(dto.lastWorkingDay !== undefined && { lastWorkingDay: dto.lastWorkingDay ? new Date(dto.lastWorkingDay) : null }),
      ...(isExiting ? { relievedAt: new Date() } : dto.status === 'Active' ? { relievedAt: null } : {}),
    };

    const include: any = {
      department: true,
      designation: true,
      branch: true,
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeId: true,
        },
      },
    };

    const updatedEmployee = await (this.prisma.employee as any).update({
      where: { id },
      data: updateData,
      include,
    });

    // Automatically sync status update to User table if status changed
    if (dto.status) {
      let targetUserId = existingEmployee.userId;
      if (!targetUserId) {
        const userByOldEmail = await this.prisma.user.findFirst({
          where: { tenantId, email: { equals: existingEmployee.email, mode: 'insensitive' } },
        });
        if (userByOldEmail) {
          targetUserId = userByOldEmail.id;
        }
      }

      if (targetUserId) {
        const isUserActive = dto.status === 'Active' || dto.status === 'OnLeave';
        await this.prisma.user.update({
          where: { id: targetUserId },
          data: { isActive: isUserActive },
        }).catch((err) => {
          console.warn(`[Sync User Status] Failed to update user status for ${targetUserId}:`, err.message);
        });
      }

      if (isExiting) {
        await this.prisma.asset.updateMany({
          where: { tenantId, assignedToId: id },
          data: { assignedToId: null, status: 'Available' },
        }).catch(() => {});
      }
    }

    // Automatically sync email update to User table if email changed and user account exists
    if (dto.email && dto.email.trim() && dto.email.trim().toLowerCase() !== existingEmployee.email.trim().toLowerCase()) {
      const newEmail = dto.email.trim().toLowerCase();
      let targetUserId = existingEmployee.userId;

      if (!targetUserId) {
        const userByOldEmail = await this.prisma.user.findFirst({
          where: { tenantId, email: { equals: existingEmployee.email, mode: 'insensitive' } },
        });
        if (userByOldEmail) {
          targetUserId = userByOldEmail.id;
          await (this.prisma.employee as any).update({
            where: { id },
            data: { userId: userByOldEmail.id },
          }).catch(() => {});
        }
      }

      if (targetUserId) {
        await this.prisma.user.update({
          where: { id: targetUserId },
          data: { email: newEmail },
        }).catch((err) => {
          console.warn(`[Sync User Email] Failed to update user ${targetUserId}:`, err.message);
        });
      }
    }

    return updatedEmployee;
  }

  async deleteEmployee(tenantIdInput: string, id: string) {
    if (!isUuid(id)) return null;

    const tenantId = await this.getValidTenantId(tenantIdInput);
    const whereClause: any = { id };
    if (tenantId) whereClause.tenantId = tenantId;

    const emp = await this.prisma.employee.findFirst({
      where: whereClause,
    });

    if (!emp) return null;

    if (emp.userId) {
      // Deactivate associated user login account so they cannot sign in
      await this.prisma.user.update({
        where: { id: emp.userId },
        data: { isActive: false },
      }).catch(() => {});
    }

    return this.prisma.employee.delete({
      where: { id: emp.id },
    });
  }

  /**
   * Helper to retrieve department code created in tenant:
   * Uses department.code if present, or fallback '00' if missing.
   */
  getDepartmentCode(code?: string | null): string {
    if (code && code.trim()) {
      return code.trim();
    }
    return '00';
  }

  /**
   * Generates Employee ID in YYDDNNNN format (8 digits):
   * - YY: 2-digit hire year
   * - DD: department code created in tenant
   * - NNNN: 4-digit sequential count zero-padded for the hire year
   */
  async generateEmployeeCode(tenantId: string, departmentId?: string | null, joiningDate?: Date | string | null): Promise<string> {
    const hireDate = joiningDate ? new Date(joiningDate) : new Date();
    const hireYear = isNaN(hireDate.getTime()) ? new Date().getFullYear() : hireDate.getFullYear();
    const yy = String(hireYear).slice(-2);

    let dd = '00';
    if (departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: departmentId },
      });
      if (department) {
        dd = this.getDepartmentCode(department.code);
      }
    }

    const yearStart = new Date(hireYear, 0, 1);
    const yearEnd = new Date(hireYear + 1, 0, 1);

    const countInYear = await this.prisma.employee.count({
      where: {
        tenantId,
        joiningDate: {
          gte: yearStart,
          lt: yearEnd,
        },
      },
    });

    let sequence = countInYear + 1;
    let candidateCode = `${yy}${dd}${String(sequence).padStart(4, '0')}`;

    while (await this.prisma.employee.findFirst({ where: { tenantId, employeeId: candidateCode } })) {
      sequence++;
      candidateCode = `${yy}${dd}${String(sequence).padStart(4, '0')}`;
    }

    return candidateCode;
  }

  // ─── 3. Organization ──────────────────────────────────────────────────────
  async getDepartments(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.department.findMany({
      where: { tenantId },
      include: { _count: { select: { employees: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createDepartment(tenantId: string, dto: any) {
    return this.prisma.department.create({
      data: {
        tenantId,
        name: dto.name,
        code: dto.code,
        costCenter: dto.costCenter,
        ...(dto.permissions && { permissions: dto.permissions }),
      },
    });
  }

  async updateDepartment(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.department, id, tenantId, 'Department');
    return this.prisma.department.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.code && { code: dto.code }),
        ...(dto.costCenter !== undefined && { costCenter: dto.costCenter }),
        ...(dto.permissions && { permissions: dto.permissions }),
      },
    });
  }

  async updateDepartmentPermissions(tenantId: string, id: string, permissions: string[]) {
    await this.ensureInTenant(this.prisma.department, id, tenantId, 'Department');
    return (this.prisma.department as any).update({
      where: { id },
      data: { permissions },
    });
  }

  async deleteDepartment(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.department, id, tenantId, 'Department');
    return this.prisma.department.delete({
      where: { id },
    });
  }

  async getDesignations(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.designation.findMany({
      where: { tenantId },
      include: { _count: { select: { employees: true } } },
      orderBy: { title: 'asc' },
    });
  }

  async createDesignation(tenantId: string, dto: any) {
    return this.prisma.designation.create({
      data: { tenantId, title: dto.title, code: dto.code, grade: dto.grade },
    });
  }

  async updateDesignation(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.designation, id, tenantId, 'Designation');
    return this.prisma.designation.update({
      where: { id },
      data: {
        ...(dto.title && { title: dto.title }),
        ...(dto.code && { code: dto.code }),
        ...(dto.grade !== undefined && { grade: dto.grade }),
      },
    });
  }

  async deleteDesignation(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.designation, id, tenantId, 'Designation');
    return this.prisma.designation.delete({
      where: { id },
    });
  }

  async getBranches(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.branch.findMany({
      where: { tenantId },
      include: { _count: { select: { employees: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createBranch(tenantId: string, dto: any) {
    return this.prisma.branch.create({
      data: {
        tenantId,
        name: dto.name,
        city: dto.city,
        country: dto.country || 'USA',
        isHeadquarters: dto.isHeadquarters || false,
        ...(dto.latitude !== undefined && dto.latitude !== '' ? { latitude: Number(dto.latitude) } : {}),
        ...(dto.longitude !== undefined && dto.longitude !== '' ? { longitude: Number(dto.longitude) } : {}),
        ...(dto.radiusMeters !== undefined && dto.radiusMeters !== '' ? { radiusMeters: Number(dto.radiusMeters) } : {}),
      },
    });
  }

  async updateBranch(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.branch, id, tenantId, 'Branch');
    if (dto.isHeadquarters) {
      await this.prisma.branch.updateMany({
        where: { tenantId },
        data: { isHeadquarters: false },
      });
    }
    return this.prisma.branch.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.city && { city: dto.city }),
        ...(dto.country && { country: dto.country }),
        ...(dto.isHeadquarters !== undefined && { isHeadquarters: dto.isHeadquarters }),
        ...(dto.latitude !== undefined ? { latitude: dto.latitude === '' || dto.latitude === null ? null : Number(dto.latitude) } : {}),
        ...(dto.longitude !== undefined ? { longitude: dto.longitude === '' || dto.longitude === null ? null : Number(dto.longitude) } : {}),
        ...(dto.radiusMeters !== undefined ? { radiusMeters: Number(dto.radiusMeters) || 200 } : {}),
      },
    });
  }

  async deleteBranch(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.branch, id, tenantId, 'Branch');
    return this.prisma.branch.delete({
      where: { id },
    });
  }

  // ─── 4. Attendance ────────────────────────────────────────────────────────
  async getAttendances(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.attendance.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { date: 'desc' },
      take: 100,
    });
  }

  async recordAttendance(tenantId: string, dto: any) {
    return this.prisma.attendance.create({
      data: {
        tenantId,
        employeeId: dto.employeeId,
        date: dto.date || new Date().toISOString().split('T')[0],
        checkIn: dto.checkIn || '09:00 AM',
        checkOut: dto.checkOut || '06:00 PM',
        status: dto.status || 'Present',
        regularized: dto.regularized || false,
      },
    });
  }

  // ─── 5. Leave & Holidays ──────────────────────────────────────────────────
  async getLeaveRequests(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.leaveRequest.findMany({
      where: { tenantId },
      include: { employee: { include: { manager: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createLeaveRequest(tenantId: string, dto: any) {
    return this.prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId: dto.employeeId,
        leaveType: dto.leaveType || 'Paid',
        startDate: dto.startDate,
        endDate: dto.endDate,
        daysCount: dto.daysCount || 1,
        reason: dto.reason,
        status: 'Pending',
      },
    });
  }

  async updateLeaveStatus(tenantId: string, id: string, status: string) {
    return this.prisma.leaveRequest.updateMany({
      where: { id, tenantId },
      data: { status },
    });
  }

  async getLeaveAllocations(tenantIdInput: string, employeeId?: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    const whereClause: any = { tenantId };
    if (employeeId) whereClause.employeeId = employeeId;
    return (this.prisma as any).leaveAllocation.findMany({
      where: whereClause,
      include: {
        employee: {
          include: { department: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsertLeaveAllocation(tenantId: string, dto: { employeeId?: string; departmentId?: string; leaveType?: string; allocatedDays?: number }) {
    const leaveType = dto.leaveType?.trim() || 'Sick Leave';
    const allocatedDays = Number(dto.allocatedDays) >= 0 ? Number(dto.allocatedDays) : 10;

    if (dto.departmentId) {
      const deptEmployees = await this.prisma.employee.findMany({
        where: { tenantId, departmentId: dto.departmentId },
      });

      const results = [];
      for (const emp of deptEmployees) {
        const alloc = await (this.prisma as any).leaveAllocation.upsert({
          where: {
            tenantId_employeeId_leaveType: {
              tenantId,
              employeeId: emp.id,
              leaveType,
            },
          },
          update: { allocatedDays },
          create: {
            tenantId,
            employeeId: emp.id,
            leaveType,
            allocatedDays,
            usedDays: 0,
          },
          include: { employee: { include: { department: true } } },
        });
        results.push(alloc);
      }
      return results;
    } else if (dto.employeeId) {
      return (this.prisma as any).leaveAllocation.upsert({
        where: {
          tenantId_employeeId_leaveType: {
            tenantId,
            employeeId: dto.employeeId,
            leaveType,
          },
        },
        update: { allocatedDays },
        create: {
          tenantId,
          employeeId: dto.employeeId,
          leaveType,
          allocatedDays,
          usedDays: 0,
        },
        include: { employee: { include: { department: true } } },
      });
    } else {
      throw new Error('Either employeeId or departmentId must be provided');
    }
  }

  async deleteLeaveAllocation(tenantId: string, id: string) {
    return (this.prisma as any).leaveAllocation.deleteMany({
      where: { id, tenantId },
    });
  }

  async getHolidays(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.holiday.findMany({
      where: { tenantId },
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { date: 'asc' },
    });
  }

  async createHoliday(tenantId: string, dto: any) {
    return this.prisma.holiday.create({
      data: {
        tenantId,
        branchId: isUuid(dto.branchId) ? dto.branchId : null,
        title: dto.title,
        date: dto.date,
        isMandatory: dto.isMandatory ?? true,
      },
    });
  }

  async deleteHoliday(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.holiday, id, tenantId, 'Holiday');
    return this.prisma.holiday.delete({ where: { id } });
  }

  // ─── 6. Shifts ─────────────────────────────────────────────────────────────
  async getShifts(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return (this.prisma.shift as any).findMany({
      where: { tenantId },
      include: {
        _count: {
          select: { employees: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createShift(tenantId: string, dto: any) {
    return this.prisma.shift.create({
      data: {
        tenantId,
        name: dto.name,
        startTime: dto.startTime,
        endTime: dto.endTime,
        breakDuration: (dto.breakDuration !== undefined && !isNaN(parseInt(dto.breakDuration))) ? parseInt(dto.breakDuration) : 60,
      },
    });
  }

  async deleteShift(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.shift, id, tenantId, 'Shift');
    return this.prisma.shift.delete({
      where: { id },
    });
  }

  async assignShiftToEmployee(tenantId: string, employeeId: string, shiftId: string | null) {
    await this.ensureInTenant(this.prisma.employee, employeeId, tenantId, 'Employee');
    return (this.prisma.employee as any).update({
      where: { id: employeeId },
      data: { shiftId: shiftId || null },
      include: { shift: true, department: true },
    });
  }

  async bulkAssignShift(tenantId: string, employeeIds: string[], shiftId: string | null) {
    return (this.prisma.employee as any).updateMany({
      where: {
        tenantId,
        id: { in: employeeIds },
      },
      data: {
        shiftId: shiftId || null,
      },
    });
  }

  // ─── 7. Payroll Engine (India Statutory, LOP, Overtime, Expenses, F&F) ───
  async getPayrollConfig(tenantId: string) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      return {
        basicPercentage: 50,
        hraPercentage: 30,
        pfEnabled: true,
        pfWageCap: true,
        esiEnabled: true,
        ptEnabled: true,
        lwfEnabled: false,
        taxSlabType: 'New Regime',
        payCycleDay: 30,
      };
    }
    return this.prisma.payrollConfig.upsert({
      where: { tenantId: validTenantId },
      update: {},
      create: {
        tenantId: validTenantId,
        basicPercentage: 50,
        hraPercentage: 30,
        pfEnabled: true,
        pfWageCap: true,
        esiEnabled: true,
        ptEnabled: true,
        lwfEnabled: false,
      },
    });
  }

  async updatePayrollConfig(tenantId: string, dto: any) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      throw new BadRequestException('Valid Tenant ID is required');
    }
    const data = {
      basicPercentage: dto.basicPercentage !== undefined ? Number(dto.basicPercentage) : undefined,
      hraPercentage: dto.hraPercentage !== undefined ? Number(dto.hraPercentage) : undefined,
      pfEnabled: dto.pfEnabled !== undefined ? Boolean(dto.pfEnabled) : undefined,
      pfWageCap: dto.pfWageCap !== undefined ? Boolean(dto.pfWageCap) : undefined,
      esiEnabled: dto.esiEnabled !== undefined ? Boolean(dto.esiEnabled) : undefined,
      ptEnabled: dto.ptEnabled !== undefined ? Boolean(dto.ptEnabled) : undefined,
      lwfEnabled: dto.lwfEnabled !== undefined ? Boolean(dto.lwfEnabled) : undefined,
      taxSlabType: dto.taxSlabType,
      payCycleDay: dto.payCycleDay !== undefined ? Number(dto.payCycleDay) : undefined,
    };
    return this.prisma.payrollConfig.upsert({
      where: { tenantId: validTenantId },
      update: data,
      create: { tenantId: validTenantId, ...data },
    });
  }

  private parseMonthToPrefix(monthLabel: string): string {
    const months: Record<string, string> = {
      january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
      july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
    };
    const parts = (monthLabel || '').trim().split(/\s+/);
    const m = months[(parts[0] || '').toLowerCase()];
    const y = parts[1] && /^\d{4}$/.test(parts[1]) ? parts[1] : String(new Date().getFullYear());
    return m ? `${y}-${m}` : new Date().toISOString().slice(0, 7);
  }

  private computeAnnualIndiaTax(annualCtc: number, regime: string, decl?: any): number {
    if (annualCtc <= 0) return 0;
    if (regime === 'Old Regime') {
      const ded80c = Math.min(Number(decl?.section80C || 0), 150000);
      const ded80d = Math.min(Number(decl?.section80D || 0), 75000);
      const hraEx = Math.max(0, Number(decl?.hraExemption || 0));
      const other = Math.max(0, Number(decl?.otherDeductions || 0));
      const taxable = Math.max(0, annualCtc - 50000 - ded80c - ded80d - hraEx - other);
      if (taxable <= 500000) return 0;
      let tax = 0;
      if (taxable > 1000000) {
        tax += (taxable - 1000000) * 0.30 + 112500;
      } else if (taxable > 500000) {
        tax += (taxable - 500000) * 0.20 + 12500;
      } else if (taxable > 250000) {
        tax += (taxable - 250000) * 0.05;
      }
      return Math.round(tax * 1.04);
    }
    // New Regime (FY 2025-26/26-27)
    const taxable = Math.max(0, annualCtc - 75000);
    if (taxable <= 1200000) return 0;
    let tax = 0;
    const slabs = [
      { limit: 2400000, rate: 0.30 },
      { limit: 2000000, rate: 0.25 },
      { limit: 1600000, rate: 0.20 },
      { limit: 1200000, rate: 0.15 },
      { limit: 800000, rate: 0.10 },
      { limit: 400000, rate: 0.05 },
    ];
    let remaining = taxable;
    for (const slab of slabs) {
      if (remaining > slab.limit) {
        tax += (remaining - slab.limit) * slab.rate;
        remaining = slab.limit;
      }
    }
    return Math.round(tax * 1.04);
  }

  private async computePayrollLines(tenantId: string, month: string) {
    const monthPrefix = this.parseMonthToPrefix(month);
    const [
      allEmployees,
      config,
      branding,
      declarations,
      approvedExpenses,
      pendingAdhoc,
      unpaidLeaves,
      attendances,
      previousRun,
    ] = await Promise.all([
      this.prisma.employee.findMany({
        where: { tenantId },
        include: { department: true, designation: true },
      }),
      this.getPayrollConfig(tenantId),
      this.getTenantBranding(tenantId),
      this.prisma.taxDeclaration.findMany({ where: { tenantId } }),
      this.prisma.expenseClaim.findMany({
        where: { tenantId, status: 'Approved', payrollRunId: null },
      }),
      this.prisma.adhocPayout.findMany({
        where: { tenantId, status: 'Pending', payrollRunId: null },
      }),
      this.prisma.leaveRequest.findMany({
        where: { tenantId, status: 'Approved' },
      }),
      this.prisma.attendance.findMany({
        where: { tenantId, date: { startsWith: monthPrefix } },
      }),
      this.prisma.payrollRun.findFirst({
        where: { tenantId },
        include: { payslips: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const expenseByEmp = new Map<string, any[]>();
    for (const exp of approvedExpenses) {
      const list = expenseByEmp.get(exp.employeeId) || [];
      list.push(exp);
      expenseByEmp.set(exp.employeeId, list);
    }

    const adhocByEmp = new Map<string, any[]>();
    for (const ap of pendingAdhoc) {
      if (ap.month === month || ap.type === 'FnF_Settlement') {
        const list = adhocByEmp.get(ap.employeeId) || [];
        list.push(ap);
        adhocByEmp.set(ap.employeeId, list);
      }
    }

    const declByEmp = new Map<string, any>();
    for (const d of declarations) {
      declByEmp.set(d.employeeId, d);
    }

    const prevNetByEmp = new Map<string, number>();
    for (const p of previousRun?.payslips || []) {
      prevNetByEmp.set(p.employeeId, p.netPay);
    }

    // Include Active employees + any Relieved/Offboarding employee with pending F&F/expenses
    const employees = allEmployees.filter(
      (e) =>
        e.status === 'Active' ||
        (expenseByEmp.get(e.id)?.length || 0) > 0 ||
        (adhocByEmp.get(e.id)?.length || 0) > 0,
    );

    const currencySymbol = branding?.currencySymbol || '₹';
    const basicPct = (config?.basicPercentage ?? 50) / 100;
    const hraPct = (config?.hraPercentage ?? 30) / 100;
    const specialPct = Math.max(0, 1 - basicPct - hraPct);
    const pfEnabled = config?.pfEnabled ?? true;
    const pfWageCap = (config as any)?.pfWageCap ?? true;
    const esiEnabled = config?.esiEnabled ?? true;
    const ptEnabled = (config as any)?.ptEnabled ?? true;
    const lwfEnabled = (config as any)?.lwfEnabled ?? false;

    const computed = employees.map((emp) => {
      const annualCtc = emp.salary && emp.salary > 0 ? emp.salary : 0;
      const monthlyCtc = emp.status === 'Active' ? annualCtc / 12 : 0;
      const basic = Math.round(monthlyCtc * basicPct);
      const hra = Math.round(monthlyCtc * hraPct);
      const specialAllowance = Math.max(0, Math.round(monthlyCtc - basic - hra));

      const empLeaves = unpaidLeaves.filter(
        (l) =>
          l.employeeId === emp.id &&
          /unpaid|lop|without/i.test(l.leaveType) &&
          (l.startDate.startsWith(monthPrefix) || l.endDate.startsWith(monthPrefix)),
      );
      const lopDays = empLeaves.reduce((s, l) => s + (l.daysCount || 0), 0);
      const lopDeduction = lopDays > 0 && monthlyCtc > 0 ? Math.round((monthlyCtc / 30) * lopDays) : 0;

      const empAtt = attendances.filter((a) => a.employeeId === emp.id);
      const otMinutes = empAtt.reduce((s, a) => s + Math.max(0, (a.totalWorkMinutes || 0) - 540), 0);
      const hourlyRate = monthlyCtc > 0 ? monthlyCtc / 176 : 0;
      const overtimePay = otMinutes > 0 ? Math.round((otMinutes / 60) * hourlyRate) : 0;

      const empExpenses = expenseByEmp.get(emp.id) || [];
      const reimbursements = Math.round(empExpenses.reduce((s, x) => s + (x.amount || 0), 0));

      const empAdhoc = adhocByEmp.get(emp.id) || [];
      const adhocPayouts = Math.round(empAdhoc.reduce((s, x) => s + (x.amount || 0), 0));

      const grossSalary = Math.max(0, basic + hra + specialAllowance + overtimePay - lopDeduction);

      const pfBase = pfWageCap ? Math.min(basic, 15000) : basic;
      const pfDeduction = pfEnabled && grossSalary > 0 ? Math.round(pfBase * 0.12) : 0;
      const esiDeduction = esiEnabled && grossSalary > 0 && grossSalary <= 21000 ? Math.ceil(grossSalary * 0.0075) : 0;
      const ptDeduction = ptEnabled && grossSalary >= 15000 ? 200 : 0;
      const lwfDeduction = lwfEnabled && grossSalary > 0 ? 20 : 0;

      const decl = declByEmp.get(emp.id);
      const taxRegime = decl?.regime || config?.taxSlabType || 'New Regime';
      const annualTax = emp.status === 'Active' ? this.computeAnnualIndiaTax(annualCtc, taxRegime, decl) : 0;
      const taxDeduction = Math.round(annualTax / 12);

      const totalDeductions = pfDeduction + esiDeduction + ptDeduction + lwfDeduction + taxDeduction + lopDeduction;
      const netSalary = Math.max(
        0,
        grossSalary + reimbursements + adhocPayouts - pfDeduction - esiDeduction - ptDeduction - lwfDeduction - taxDeduction,
      );

      const warnings: string[] = [];
      if (!emp.bankAccountMasked || !emp.ifscCode) warnings.push('Missing Bank/IFSC');
      if (annualCtc > 250000 && !emp.panMasked) warnings.push('Missing PAN');
      if (lopDays > 0) warnings.push(`${lopDays}d LOP`);
      const prevNet = prevNetByEmp.get(emp.id);
      if (prevNet && prevNet > 0) {
        const variancePct = Math.abs((netSalary - prevNet) / prevNet) * 100;
        if (variancePct >= 15) warnings.push(`Variance ${variancePct.toFixed(0)}% vs last run`);
      }

      return {
        emp,
        annualCtc,
        basic,
        hra,
        specialAllowance,
        overtimePay,
        reimbursements,
        adhocPayouts,
        grossSalary,
        pfDeduction,
        esiDeduction,
        ptDeduction,
        lwfDeduction,
        lopDays,
        lopDeduction,
        taxDeduction,
        taxRegime,
        totalDeductions,
        netSalary,
        warnings,
        expenseIds: empExpenses.map((x) => x.id),
        adhocIds: empAdhoc.map((x) => x.id),
      };
    });

    return { computed, currencySymbol };
  }

  async previewPayroll(tenantId: string, month: string = 'July 2026') {
    const { computed, currencySymbol } = await this.computePayrollLines(tenantId, month);
    const totalGross = computed.reduce((s, c) => s + c.grossSalary, 0);
    const totalDeductions = computed.reduce((s, c) => s + c.totalDeductions, 0);
    const totalNet = computed.reduce((s, c) => s + c.netSalary, 0);
    const warningsCount = computed.filter((c) => c.warnings.length > 0).length;

    return {
      month,
      currencySymbol,
      employeeCount: computed.length,
      totalGross,
      totalDeductions,
      totalNet,
      warningsCount,
      lines: computed.map((c) => ({
        employeeId: c.emp.id,
        employeeCode: c.emp.employeeId,
        name: `${c.emp.firstName} ${c.emp.lastName}`,
        status: c.emp.status,
        department: c.emp.department?.name || 'General',
        annualCtc: c.annualCtc,
        basic: c.basic,
        hra: c.hra,
        specialAllowance: c.specialAllowance,
        overtimePay: c.overtimePay,
        reimbursements: c.reimbursements,
        adhocPayouts: c.adhocPayouts,
        grossSalary: c.grossSalary,
        pfDeduction: c.pfDeduction,
        esiDeduction: c.esiDeduction,
        ptDeduction: c.ptDeduction,
        lwfDeduction: c.lwfDeduction,
        lopDays: c.lopDays,
        lopDeduction: c.lopDeduction,
        taxDeduction: c.taxDeduction,
        taxRegime: c.taxRegime,
        netSalary: c.netSalary,
        warnings: c.warnings,
      })),
    };
  }

  async runPayroll(tenantId: string, month: string = 'July 2026') {
    const { computed, currencySymbol } = await this.computePayrollLines(tenantId, month);
    const totalGross = computed.reduce((sum, item) => sum + item.grossSalary, 0);
    const totalDeductions = computed.reduce((sum, item) => sum + item.totalDeductions, 0);
    const totalNet = computed.reduce((sum, item) => sum + item.netSalary, 0);
    const processedDate = new Date().toISOString().split('T')[0];

    const expenseIds = computed.flatMap((c) => c.expenseIds);
    const adhocIds = computed.flatMap((c) => c.adhocIds);

    const run = await this.prisma.payrollRun.create({
      data: {
        tenantId,
        month,
        totalGross,
        totalDeductions,
        totalNet,
        employeeCount: computed.length,
        status: 'Completed',
        payslips: {
          create: computed.map((c) => ({
            tenantId,
            employeeId: c.emp.id,
            month,
            basicSalary: c.basic,
            hra: c.hra,
            specialAllowance: c.specialAllowance,
            overtimePay: c.overtimePay,
            reimbursements: c.reimbursements,
            adhocPayouts: c.adhocPayouts,
            grossSalary: c.grossSalary,
            pfDeduction: c.pfDeduction,
            esiDeduction: c.esiDeduction,
            ptDeduction: c.ptDeduction,
            lwfDeduction: c.lwfDeduction,
            lopDays: c.lopDays,
            lopDeduction: c.lopDeduction,
            taxDeduction: c.taxDeduction,
            taxRegime: c.taxRegime,
            netPay: c.netSalary,
            status: 'Paid',
          })),
        },
      },
    });

    if (expenseIds.length > 0) {
      await this.prisma.expenseClaim.updateMany({
        where: { id: { in: expenseIds }, tenantId },
        data: { status: 'Paid', payrollRunId: run.id },
      });
    }
    if (adhocIds.length > 0) {
      await this.prisma.adhocPayout.updateMany({
        where: { id: { in: adhocIds }, tenantId },
        data: { status: 'Included', payrollRunId: run.id },
      });
    }

    const payslips = computed.map((c) => ({
      id: `pay-${c.emp.id}-${run.id.slice(0, 8)}`,
      month,
      employeeId: c.emp.id,
      employeeCode: c.emp.employeeId,
      name: `${c.emp.firstName} ${c.emp.lastName}`,
      email: c.emp.email,
      department: c.emp.department?.name || 'General',
      designation: c.emp.designation?.title || 'Specialist',
      currencySymbol,
      baseSalary: c.annualCtc,
      basic: c.basic,
      hra: c.hra,
      specialAllowance: c.specialAllowance,
      overtimePay: c.overtimePay,
      reimbursements: c.reimbursements,
      adhocPayouts: c.adhocPayouts,
      grossSalary: c.grossSalary,
      pfDeduction: c.pfDeduction,
      esiDeduction: c.esiDeduction,
      ptDeduction: c.ptDeduction,
      lwfDeduction: c.lwfDeduction,
      lopDays: c.lopDays,
      lopDeduction: c.lopDeduction,
      taxDeduction: c.taxDeduction,
      taxRegime: c.taxRegime,
      totalDeductions: c.totalDeductions,
      netSalary: c.netSalary,
      status: 'Processed',
      processedDate,
    }));

    return {
      runId: run.id,
      id: run.id,
      month,
      processedCount: payslips.length,
      totalDisbursed: totalNet,
      currencySymbol,
      payslips,
    };
  }

  async getPayrollRuns(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    const branding = await this.getTenantBranding(tenantId);
    const currencySymbol = branding?.currencySymbol || '₹';

    const runs = await this.prisma.payrollRun.findMany({
      where: { tenantId },
      include: {
        payslips: {
          include: {
            employee: {
              include: { department: true, designation: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 24,
    });

    return runs.map((run) => ({
      id: run.id,
      month: run.month,
      processedCount: run.employeeCount,
      totalDisbursed: run.totalNet,
      totalGross: run.totalGross,
      totalDeductions: run.totalDeductions,
      status: run.status,
      currencySymbol,
      createdAt: run.createdAt,
      payslips: run.payslips.map((p) => ({
        id: p.id,
        month: p.month,
        employeeId: p.employeeId,
        employeeCode: p.employee?.employeeId || '',
        name: p.employee ? `${p.employee.firstName} ${p.employee.lastName}` : 'Employee',
        email: p.employee?.email || '',
        department: p.employee?.department?.name || 'General',
        designation: p.employee?.designation?.title || 'Specialist',
        currencySymbol,
        basic: p.basicSalary,
        hra: p.hra,
        specialAllowance: p.specialAllowance,
        overtimePay: (p as any).overtimePay || 0,
        reimbursements: (p as any).reimbursements || 0,
        adhocPayouts: (p as any).adhocPayouts || 0,
        grossSalary: p.grossSalary,
        pfDeduction: p.pfDeduction,
        esiDeduction: (p as any).esiDeduction || 0,
        ptDeduction: (p as any).ptDeduction || 0,
        lwfDeduction: (p as any).lwfDeduction || 0,
        lopDays: (p as any).lopDays || 0,
        lopDeduction: (p as any).lopDeduction || 0,
        taxDeduction: p.taxDeduction,
        taxRegime: (p as any).taxRegime || 'New Regime',
        totalDeductions:
          p.pfDeduction +
          ((p as any).esiDeduction || 0) +
          ((p as any).ptDeduction || 0) +
          ((p as any).lwfDeduction || 0) +
          ((p as any).lopDeduction || 0) +
          p.taxDeduction,
        netSalary: p.netPay,
        status: p.status,
        processedDate: p.createdAt.toISOString().split('T')[0],
      })),
    }));
  }

  async getBankAdvice(tenantId: string, runId: string) {
    const run = await this.prisma.payrollRun.findFirst({
      where: { id: runId, tenantId },
      include: {
        payslips: {
          include: { employee: true },
        },
      },
    });
    if (!run) throw new NotFoundException('Payroll run not found');

    return run.payslips.map((p) => ({
      employeeCode: p.employee?.employeeId || '',
      beneficiaryName: p.employee ? `${p.employee.firstName} ${p.employee.lastName}` : 'Employee',
      bankName: p.employee?.bankName || 'N/A',
      accountNumber: p.employee?.bankAccountMasked || 'MISSING',
      ifscCode: p.employee?.ifscCode || 'MISSING',
      amount: p.netPay,
      narration: `Salary ${run.month} - ${p.employee?.employeeId || ''}`,
      paymentMode: p.employee?.ifscCode ? 'NEFT' : 'HOLD',
    }));
  }

  async getExpenseClaims(tenantId: string) {
    return this.prisma.expenseClaim.findMany({
      where: { tenantId },
      include: {
        employee: { select: { id: true, employeeId: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async reviewExpenseClaim(tenantId: string, id: string, status: 'Approved' | 'Rejected') {
    const claim = await this.prisma.expenseClaim.findFirst({ where: { id, tenantId } });
    if (!claim) throw new NotFoundException('Expense claim not found');
    return this.prisma.expenseClaim.update({
      where: { id },
      data: { status, reviewedAt: new Date() },
    });
  }

  async getAdhocPayouts(tenantId: string) {
    return this.prisma.adhocPayout.findMany({
      where: { tenantId },
      include: {
        employee: { select: { id: true, employeeId: true, firstName: true, lastName: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAdhocPayout(tenantId: string, dto: any) {
    const emp = await this.prisma.employee.findFirst({ where: { id: dto.employeeId, tenantId } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.prisma.adhocPayout.create({
      data: {
        tenantId,
        employeeId: emp.id,
        type: dto.type || 'Bonus',
        title: dto.title,
        amount: Number(dto.amount),
        month: dto.month || 'July 2026',
        status: 'Pending',
      },
      include: {
        employee: { select: { id: true, employeeId: true, firstName: true, lastName: true, status: true } },
      },
    });
  }

  async deleteAdhocPayout(tenantId: string, id: string) {
    const payout = await this.prisma.adhocPayout.findFirst({ where: { id, tenantId } });
    if (!payout) throw new NotFoundException('Ad-hoc payout not found');
    if (payout.status === 'Included') {
      throw new BadRequestException('Cannot delete a payout already disbursed in payroll');
    }
    return this.prisma.adhocPayout.delete({ where: { id } });
  }

  // ─── 8. Assets ────────────────────────────────────────────────────────────
  async getAssets(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.asset.findMany({
      where: { tenantId },
      include: { assignedTo: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAsset(tenantId: string, dto: any) {
    return this.prisma.asset.create({
      data: {
        tenantId,
        name: dto.name,
        category: dto.category || 'Hardware',
        serialNumber: dto.serialNumber,
        status: dto.status || 'Available',
        assignedToId: dto.assignedToId || null,
      },
    });
  }

  async updateAsset(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.asset, id, tenantId, 'Asset');
    return this.prisma.asset.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.category ? { category: dto.category } : {}),
        ...(dto.serialNumber ? { serialNumber: dto.serialNumber } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.assignedToId !== undefined ? { assignedToId: dto.assignedToId || null } : {}),
      },
    });
  }

  async deleteAsset(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.asset, id, tenantId, 'Asset');
    return this.prisma.asset.delete({ where: { id } });
  }

  // ─── 9. Documents ─────────────────────────────────────────────────────────
  async getDocuments(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    const docs = await this.prisma.document.findMany({
      where: { tenantId, deletedAt: null },
      include: {
        employee: true,
        uploadedBy: { select: { id: true, email: true } },
        targets: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return docs.map((doc) => ({
      ...doc,
      fileUrl: normalizeFileUrl(doc.fileUrl),
    }));
  }

  async createDocument(tenantIdInput: string, dto: any, uploadedById?: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) {
      throw new BadRequestException('Invalid tenant ID');
    }

    let validUploaderId: string | null = null;
    if (uploadedById && isUuid(uploadedById)) {
      const u = await this.prisma.user.findUnique({ where: { id: uploadedById }, select: { id: true } });
      if (u) validUploaderId = u.id;
    }

    let validEmployeeId: string | null = null;
    if (dto.employeeId && typeof dto.employeeId === 'string' && isUuid(dto.employeeId.trim())) {
      const emp = await this.prisma.employee.findUnique({ where: { id: dto.employeeId.trim() }, select: { id: true } });
      if (emp) validEmployeeId = emp.id;
    }

    let validExpiresAt: Date | null = null;
    if (dto.expiresAt && typeof dto.expiresAt === 'string' && dto.expiresAt.trim() !== '') {
      const parsed = new Date(dto.expiresAt);
      if (!isNaN(parsed.getTime())) {
        validExpiresAt = parsed;
      }
    }

    const doc = await this.prisma.document.create({
      data: {
        tenantId,
        title: dto.title,
        description: dto.description || null,
        category: (dto.category || 'POLICY').toUpperCase(),
        fileUrl: normalizeFileUrl(dto.fileUrl) || '/docs/sample.pdf',
        fileSize: dto.fileSize || '1.2 MB',
        visibilityScope: dto.visibilityScope || (validEmployeeId ? 'TARGETED' : 'ALL'),
        status: dto.status || 'PUBLISHED',
        employeeId: validEmployeeId,
        uploadedById: validUploaderId,
        expiresAt: validExpiresAt,
      },
      include: {
        employee: true,
        uploadedBy: { select: { id: true, email: true } },
      },
    });

    // If targeted to a specific employee, record DocumentTarget
    if (validEmployeeId) {
      await this.prisma.documentTarget.upsert({
        where: {
          documentId_targetType_targetId: {
            documentId: doc.id,
            targetType: 'EMPLOYEE',
            targetId: validEmployeeId,
          },
        },
        create: {
          documentId: doc.id,
          targetType: 'EMPLOYEE',
          targetId: validEmployeeId,
        },
        update: {},
      }).catch(() => {});
    }

    // If targeted to a department, record DocumentTarget
    if (dto.targetDepartmentId && typeof dto.targetDepartmentId === 'string' && isUuid(dto.targetDepartmentId.trim())) {
      await this.prisma.documentTarget.upsert({
        where: {
          documentId_targetType_targetId: {
            documentId: doc.id,
            targetType: 'DEPARTMENT',
            targetId: dto.targetDepartmentId.trim(),
          },
        },
        create: {
          documentId: doc.id,
          targetType: 'DEPARTMENT',
          targetId: dto.targetDepartmentId.trim(),
        },
        update: {},
      }).catch(() => {});
    }

    return {
      ...doc,
      fileUrl: normalizeFileUrl(doc.fileUrl),
    };
  }

  async updateDocument(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.document, id, tenantId, 'Document');
    const doc = await this.prisma.document.update({
      where: { id },
      data: {
        title: dto.title !== undefined ? dto.title : undefined,
        description: dto.description !== undefined ? dto.description : undefined,
        category: dto.category !== undefined ? dto.category.toUpperCase() : undefined,
        status: dto.status !== undefined ? dto.status : undefined,
        visibilityScope: dto.visibilityScope !== undefined ? dto.visibilityScope : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        fileUrl: dto.fileUrl !== undefined ? normalizeFileUrl(dto.fileUrl) : undefined,
        fileSize: dto.fileSize !== undefined ? dto.fileSize : undefined,
      },
      include: {
        employee: true,
        uploadedBy: { select: { id: true, email: true } },
      },
    });

    return {
      ...doc,
      fileUrl: normalizeFileUrl(doc.fileUrl),
    };
  }

  async deleteDocument(tenantIdInput: string, id: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) {
      throw new BadRequestException('Invalid tenant ID');
    }
    if (!id || !isUuid(id)) {
      throw new BadRequestException('Invalid document ID');
    }
    return this.prisma.document.updateMany({
      where: { id, tenantId },
      data: { deletedAt: new Date() },
    });
  }

  // ─── 10. Recruitment ──────────────────────────────────────────────────────
  async getJobOpenings(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.jobOpening.findMany({
      where: { tenantId },
      include: { department: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createJobOpening(tenantId: string, dto: any) {
    return this.prisma.jobOpening.create({
      data: {
        tenantId,
        title: dto.title,
        departmentId: dto.departmentId || null,
        vacancies: dto.vacancies || 1,
        status: 'Open',
      },
    });
  }

  // ─── 11. Performance ─────────────────────────────────────────────────────
  async getPerformanceReviews(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.performanceReview.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPerformanceReview(tenantId: string, dto: any) {
    return this.prisma.performanceReview.create({
      data: {
        tenantId,
        employeeId: dto.employeeId,
        reviewer: dto.reviewer || 'Manager',
        rating: dto.rating ? parseFloat(dto.rating) : 4.5,
        reviewCycle: dto.reviewCycle || 'Q3 2026',
        status: dto.status || 'Completed',
      },
    });
  }

  // ─── 12. Helpdesk ─────────────────────────────────────────────────────────
  async getHelpdeskTickets(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.helpdeskTicket.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createHelpdeskTicket(tenantId: string, dto: any) {
    return this.prisma.helpdeskTicket.create({
      data: {
        tenantId,
        ticketNumber: `TICK-${Math.floor(1000 + Math.random() * 9000)}`,
        subject: dto.subject,
        category: dto.category || 'HR',
        priority: dto.priority || 'Medium',
        status: 'Open',
      },
    });
  }

  async updateHelpdeskTicket(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.helpdeskTicket, id, tenantId, 'HelpdeskTicket');
    return this.prisma.helpdeskTicket.update({
      where: { id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
      },
    });
  }

  // ─── 13. Announcements ────────────────────────────────────────────────────
  async getAnnouncements(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.announcement.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAnnouncement(tenantId: string, dto: any) {
    return this.prisma.announcement.create({
      data: {
        tenantId,
        title: dto.title,
        content: dto.content,
        category: dto.category || 'General',
      },
    });
  }

  // ─── 14. Audit Logs ───────────────────────────────────────────────────────
  async getAuditLogs(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.auditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  // ─── 15. Branding & Settings ──────────────────────────────────────────────
  async getTenantBranding(tenantId: string) {
    const validTenantId = await this.getValidTenantId(tenantId, true);
    if (!validTenantId) {
      return {
        companyName: 'Company Portal',
        primaryColor: '#4f46e5',
        secondaryColor: '#06b6d4',
        currencySymbol: '$',
        currencyCode: 'USD',
      };
    }
    let branding = await this.prisma.tenantBranding.findUnique({ where: { tenantId: validTenantId } });
    if (!branding) {
      const tenant = await this.prisma.tenant.findUnique({ where: { id: validTenantId } });
      branding = await this.prisma.tenantBranding.upsert({
        where: { tenantId: validTenantId },
        update: {},
        create: { tenantId: validTenantId, companyName: tenant?.name || 'Company Portal' },
      });
    }
    return branding;
  }

  async updateTenantBranding(tenantId: string, dto: any) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      throw new BadRequestException('Valid Tenant ID is required');
    }
    return this.prisma.tenantBranding.upsert({
      where: { tenantId: validTenantId },
      update: dto,
      create: { tenantId: validTenantId, companyName: dto.companyName || 'Company Portal', ...dto },
    });
  }

  // ─── Attendance Management ────────────────────────────────────────────────
  async getAdminAttendances(tenantIdInput: string, query?: any) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];

    const whereClause: any = { tenantId };

    if (typeof query === 'string') {
      whereClause.date = query;
    } else if (query?.date) {
      whereClause.date = query.date;
    } else if (query?.startDate && query?.endDate) {
      whereClause.date = { gte: query.startDate, lte: query.endDate };
    } else if (!query?.startDate && !query?.endDate) {
      whereClause.date = new Date().toISOString().split('T')[0];
    }

    if (query?.employeeId) {
      whereClause.employeeId = query.employeeId;
    }

    if (query?.status && query.status !== 'ALL') {
      whereClause.status = query.status;
    }

    if (query?.departmentId && query.departmentId !== 'ALL') {
      whereClause.employee = { departmentId: query.departmentId };
    }

    return (this.prisma.attendance as any).findMany({
      where: whereClause,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            email: true,
            avatar: true,
            department: true,
            designation: true,
            shift: true,
          },
        },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async getAttendanceStats(tenantIdInput: string, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) {
      return {
        date: targetDate,
        totalEmployees: 0,
        presentToday: 0,
        lateToday: 0,
        onBreakToday: 0,
        absentToday: 0,
        regularizedCount: 0,
        punctualityRate: 0,
      };
    }
    const totalEmployees = await this.prisma.employee.count({ where: { tenantId, status: 'Active' } });

    const records = await (this.prisma.attendance as any).findMany({
      where: { tenantId, date: targetDate },
    });

    let presentToday = 0;
    let lateToday = 0;
    let onBreakToday = 0;
    let regularizedCount = 0;

    records.forEach((r: any) => {
      if (r.status === 'Present') presentToday++;
      if (r.status === 'Late') lateToday++;
      if (r.currentStatus === 'ON_BREAK') onBreakToday++;
      if (r.regularized) regularizedCount++;
    });

    const absentToday = Math.max(0, totalEmployees - (presentToday + lateToday));

    return {
      date: targetDate,
      totalEmployees,
      presentToday,
      lateToday,
      onBreakToday,
      absentToday,
      regularizedCount,
      punctualityRate: totalEmployees > 0 ? Math.round(((presentToday) / totalEmployees) * 100) : 0,
    };
  }

  async markManualAttendance(tenantId: string, dto: any) {
    const dateStr = dto.date || new Date().toISOString().split('T')[0];

    const existing = await (this.prisma.attendance as any).findFirst({
      where: { tenantId, employeeId: dto.employeeId, date: dateStr },
    });

    const data: any = {
      tenantId,
      employeeId: dto.employeeId,
      date: dateStr,
      checkIn: dto.checkIn || '09:00 AM',
      checkOut: dto.checkOut || '06:00 PM',
      status: dto.status || 'Present',
      regularized: dto.regularized ?? true,
      currentStatus: dto.currentStatus || 'CLOCKED_OUT',
      totalWorkMinutes: dto.totalWorkMinutes || 540,
    };

    if (existing) {
      return (this.prisma.attendance as any).update({
        where: { id: existing.id },
        data,
      });
    }

    return (this.prisma.attendance as any).create({ data });
  }

  async bulkMarkAttendance(tenantId: string, dto: { employeeIds: string[]; date: string; status: string }) {
    const dateStr = dto.date || new Date().toISOString().split('T')[0];
    const results = [];

    for (const empId of dto.employeeIds) {
      const rec = await this.markManualAttendance(tenantId, {
        employeeId: empId,
        date: dateStr,
        status: dto.status,
        checkIn: dto.status === 'Present' ? '09:00 AM' : dto.status === 'Late' ? '10:15 AM' : null,
        checkOut: dto.status === 'Absent' ? null : '06:00 PM',
      });
      results.push(rec);
    }
    return results;
  }

  async regularizeAttendance(tenantId: string, attendanceId: string, dto: any) {
    await this.ensureInTenant(this.prisma.attendance, attendanceId, tenantId, 'Attendance');
    return (this.prisma.attendance as any).update({
      where: { id: attendanceId },
      data: {
        regularized: true,
        status: dto.status || 'Present',
        checkIn: dto.checkIn,
        checkOut: dto.checkOut,
      },
    });
  }

  // ─── Organization Timesheets (HR View) ───────────────────────────────────
  async getAllTimesheets(tenantIdInput: string, query?: any) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];

    const whereClause: any = { tenantId };

    if (query?.date) {
      whereClause.date = query.date;
    } else if (query?.month) {
      whereClause.date = { startsWith: query.month };
    }

    if (query?.status && query.status !== 'ALL') {
      whereClause.status = query.status;
    }

    if (query?.employeeId) {
      whereClause.employeeId = query.employeeId;
    }

    if (query?.departmentId && query.departmentId !== 'ALL') {
      whereClause.employee = { departmentId: query.departmentId };
    }

    return (this.prisma.timesheet as any).findMany({
      where: whereClause,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            email: true,
            department: true,
            designation: true,
            avatar: true,
          },
        },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async updateTimesheetStatus(tenantIdInput: string, timesheetId: string, status: string, notes?: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) throw new BadRequestException('Invalid tenant');

    return (this.prisma.timesheet as any).update({
      where: { id: timesheetId, tenantId },
      data: {
        status,
        ...(notes ? { notes } : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
      },
    });
  }

  // ─── 16. SMTP Credentials & Email Settings ─────────────────────────────────
  private async getRawSmtpConfig(tenantId: string) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      return {
        host: 'smtp.gmail.com',
        port: 587,
        username: '',
        password: '',
        encryption: 'TLS',
        fromEmail: 'no-reply@company.com',
        fromName: 'HR System',
        isVerified: false,
      };
    }
    let config = await (this.prisma as any).smtpConfig.findUnique({ where: { tenantId: validTenantId } });
    if (!config) {
      const branding = await this.getTenantBranding(validTenantId);
      config = await (this.prisma as any).smtpConfig.upsert({
        where: { tenantId: validTenantId },
        update: {},
        create: {
          tenantId: validTenantId,
          host: 'smtp.gmail.com',
          port: 587,
          username: '',
          password: '',
          encryption: 'TLS',
          fromEmail: 'no-reply@company.com',
          fromName: `${branding?.companyName || 'Acme'} HR System`,
          isVerified: false,
        },
      });
    }
    return config;
  }

  async getSmtpConfig(tenantId: string) {
    const config = await this.getRawSmtpConfig(tenantId);
    return {
      ...config,
      password: config?.password ? '********' : '',
    };
  }

  async updateSmtpConfig(tenantId: string, dto: any) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      throw new BadRequestException('Valid Tenant ID is required');
    }
    const shouldUpdatePassword =
      dto.password !== undefined && dto.password !== '********';

    const saved = await (this.prisma as any).smtpConfig.upsert({
      where: { tenantId: validTenantId },
      update: {
        host: dto.host,
        port: Number(dto.port) || 587,
        username: dto.username,
        ...(shouldUpdatePassword ? { password: dto.password } : {}),
        encryption: dto.encryption || 'TLS',
        fromEmail: dto.fromEmail,
        fromName: dto.fromName,
        isVerified: dto.isVerified ?? false,
      },
      create: {
        tenantId: validTenantId,
        host: dto.host || 'smtp.gmail.com',
        port: Number(dto.port) || 587,
        username: dto.username || '',
        password: shouldUpdatePassword ? dto.password : '',
        encryption: dto.encryption || 'TLS',
        fromEmail: dto.fromEmail || 'no-reply@company.com',
        fromName: dto.fromName || 'Acme HR System',
        isVerified: false,
      },
    });
    return {
      ...saved,
      password: saved?.password ? '********' : '',
    };
  }

  async testSmtpConnection(tenantId: string, dto: { testEmail: string; host?: string; port?: number; username?: string; password?: string; encryption?: string; fromEmail?: string; fromName?: string }) {
    const config = await this.getRawSmtpConfig(tenantId);
    const host = dto.host || config.host;
    let port = Number(dto.port) || config.port;
    const username = dto.username !== undefined ? dto.username : config.username;
    if (dto.password === '********') {
      dto.password = undefined;
    }
    const password = dto.password !== undefined ? dto.password : config.password;
    const encryption = dto.encryption || config.encryption;
    const fromEmail = dto.fromEmail || config.fromEmail;
    const fromName = dto.fromName || config.fromName;

    let secure = encryption === 'SSL' || port === 465;

    let transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: username ? { user: username, pass: password } : undefined,
      tls: {
        rejectUnauthorized: false,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
    });

    try {
      try {
        await transporter.verify();
      } catch (verifyErr: any) {
        // If port 587 or 25 timed out, auto-fallback to Port 465 (SSL)
        const isTimeout = verifyErr.code === 'ETIMEDOUT' || verifyErr.message?.toLowerCase().includes('timeout');
        if (isTimeout && port !== 465) {
          const fallbackTransporter = nodemailer.createTransport({
            host,
            port: 465,
            secure: true,
            auth: username ? { user: username, pass: password } : undefined,
            tls: { rejectUnauthorized: false },
            connectionTimeout: 8000,
            greetingTimeout: 8000,
            socketTimeout: 12000,
          });

          // Verify with fallback on port 465
          await fallbackTransporter.verify();

          // Adopt working 465 settings
          transporter = fallbackTransporter;
          port = 465;
          secure = true;
          await (this.prisma as any).smtpConfig.update({
            where: { tenantId },
            data: { port: 465, encryption: 'SSL' },
          }).catch(() => {});
        } else {
          throw verifyErr;
        }
      }

      const info = await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: dto.testEmail,
        subject: 'HRMS2 - SMTP Connection Test Success',
        text: `Hello,\n\nThis is an automated test email sent from your HRMS2 Corporate Portal to verify SMTP credentials.\n\nSMTP Host: ${host}:${port}\nEncryption: ${port === 465 ? 'SSL' : encryption}\nSender: ${fromEmail}\nTimestamp: ${new Date().toISOString()}\n\nBest regards,\nHRMS2 Admin Team`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 600px; background-color: #ffffff;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
              <h2 style="color: #4f46e5; margin: 0; font-size: 20px;">SMTP Connection Verified!</h2>
            </div>
            <p style="color: #4b5563; font-size: 14px; line-height: 1.5;">Your corporate SMTP mail server configuration is active and communicating properly.</p>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 4px 0; font-size: 13px; color: #334155;"><strong>SMTP Host:</strong> ${host}:${port}</p>
              <p style="margin: 4px 0; font-size: 13px; color: #334155;"><strong>Encryption:</strong> ${port === 465 ? 'SSL' : encryption}</p>
              <p style="margin: 4px 0; font-size: 13px; color: #334155;"><strong>Sender Address:</strong> ${fromEmail}</p>
              <p style="margin: 4px 0; font-size: 13px; color: #334155;"><strong>Test Recipient:</strong> ${dto.testEmail}</p>
              <p style="margin: 4px 0; font-size: 13px; color: #334155;"><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
            </div>
            <p style="color: #64748b; font-size: 12px; margin-top: 20px;">Sent automatically via HRMS2 Admin Settings Command.</p>
          </div>
        `,
      });

      await (this.prisma as any).smtpConfig.update({
        where: { tenantId },
        data: { isVerified: true },
      });

      return {
        success: true,
        message: `Test email successfully sent to ${dto.testEmail}${port === 465 && dto.port === 587 ? ' (Switched to Port 465 SSL because Port 587 was blocked)' : ''}`,
        messageId: info.messageId,
      };
    } catch (error: any) {
      await (this.prisma as any).smtpConfig.update({
        where: { tenantId },
        data: { isVerified: false },
      }).catch(() => {});

      let hint = '';
      if (error.code === 'EAUTH' || error.responseCode === 535 || error.message?.includes('535') || error.message?.includes('auth')) {
        hint = ` (Authentication failed: The mail server ${host} is reachable, but rejected the credentials for "${username}". Please verify your email password or app password).`;
      } else if (error.code === 'ETIMEDOUT') {
        hint = port === 587
          ? ' (Port 587 timed out. Port 587 is frequently blocked by ISPs or firewalls. Please switch to Port 465 with SSL encryption).'
          : ' (Connection timed out. Please check if the host and port are reachable).';
      } else if (error.code === 'ECONNREFUSED') {
        hint = ` (Connection refused by ${host}:${port}. Please verify the host and port).`;
      }

      throw new BadRequestException(`SMTP Connection Failed: ${error.message}${hint}`);
    }
  }

  // ─── 17. HR Operations Email Templates ─────────────────────────────────────
  async seedDefaultEmailTemplates(tenantId: string) {
    const defaults = [
      {
        name: 'Onboarding Welcome Email',
        code: 'ONBOARDING_WELCOME',
        category: 'ONBOARDING',
        subject: 'Welcome to {{company_name}}, {{employee_name}}!',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #4f46e5; margin-top: 0;">Welcome to {{company_name}}!</h2>
  <p>Dear <strong>{{employee_name}}</strong>,</p>
  <p>We are delighted to welcome you to our team as <strong>{{designation}}</strong> in the <strong>{{department}}</strong> department!</p>
  <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 4px 0;"><strong>Employee ID:</strong> {{employee_id}}</p>
    <p style="margin: 4px 0;"><strong>Department:</strong> {{department}}</p>
    <p style="margin: 4px 0;"><strong>Designation:</strong> {{designation}}</p>
  </div>
  <p>Please log in to your employee portal to complete your profile setup and review your onboarding checklist:</p>
  <p style="text-align: center; margin: 30px 0;">
    <a href="{{login_url}}" style="background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; display: inline-block;">Access Employee Portal</a>
  </p>
  <p>If you have any questions, feel free to reach out to your manager or HR Operations.</p>
  <br/>
  <p>Warm regards,<br/><strong>HR Operations Team</strong><br/>{{company_name}}</p>
</div>`,
        placeholders: ['employee_name', 'company_name', 'designation', 'department', 'employee_id', 'login_url'],
        isSystem: true,
        isActive: true,
      },
      {
        name: 'Leave Request Approved',
        code: 'LEAVE_APPROVED',
        category: 'LEAVE',
        subject: 'Leave Request Approved - {{leave_type}}',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #10b981; margin-top: 0;">Leave Request Approved</h2>
  <p>Hello <strong>{{employee_name}}</strong>,</p>
  <p>Your request for <strong>{{leave_type}}</strong> has been <strong>APPROVED</strong> by {{manager_name}}.</p>
  <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 16px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 4px 0; color: #065f46;"><strong>Leave Category:</strong> {{leave_type}}</p>
    <p style="margin: 4px 0; color: #065f46;"><strong>Duration:</strong> {{start_date}} to {{end_date}} ({{days_count}} days)</p>
    <p style="margin: 4px 0; color: #065f46;"><strong>Approved By:</strong> {{manager_name}}</p>
  </div>
  <p>Enjoy your scheduled leave!</p>
  <br/>
  <p>Best regards,<br/><strong>HR & People Operations</strong></p>
</div>`,
        placeholders: ['employee_name', 'leave_type', 'start_date', 'end_date', 'days_count', 'manager_name'],
        isSystem: true,
        isActive: true,
      },
      {
        name: 'Leave Request Rejected',
        code: 'LEAVE_REJECTED',
        category: 'LEAVE',
        subject: 'Leave Request Status Update - {{leave_type}}',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #ef4444; margin-top: 0;">Leave Request Declined</h2>
  <p>Hello <strong>{{employee_name}}</strong>,</p>
  <p>Your request for <strong>{{leave_type}}</strong> from {{start_date}} to {{end_date}} could not be approved at this time.</p>
  <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 16px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 4px 0; color: #991b1b;"><strong>Reason / Notes:</strong> {{rejection_reason}}</p>
    <p style="margin: 4px 0; color: #991b1b;"><strong>Reviewed By:</strong> {{manager_name}}</p>
  </div>
  <p>Please contact your direct manager if you need to adjust your request or discuss further schedule options.</p>
  <br/>
  <p>Best regards,<br/><strong>HR Operations</strong></p>
</div>`,
        placeholders: ['employee_name', 'leave_type', 'start_date', 'end_date', 'rejection_reason', 'manager_name'],
        isSystem: true,
        isActive: true,
      },
      {
        name: 'Interview Schedule Invitation',
        code: 'INTERVIEW_INVITATION',
        category: 'RECRUITMENT',
        subject: 'Interview Schedule: {{job_title}} at {{company_name}}',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #4f46e5; margin-top: 0;">Interview Invitation</h2>
  <p>Dear <strong>{{candidate_name}}</strong>,</p>
  <p>Thank you for your interest in joining <strong>{{company_name}}</strong>! We reviewed your background for the <strong>{{job_title}}</strong> position and would love to schedule an interview.</p>
  <div style="background-color: #f5f3ff; border: 1px solid #ddd6fe; padding: 16px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 4px 0; color: #5b21b6;"><strong>Position:</strong> {{job_title}}</p>
    <p style="margin: 4px 0; color: #5b21b6;"><strong>Date & Time:</strong> {{interview_date}} at {{interview_time}}</p>
    <p style="margin: 4px 0; color: #5b21b6;"><strong>Format / Mode:</strong> {{interview_mode}}</p>
  </div>
  <p>Please reply to confirm your availability for this slot.</p>
  <br/>
  <p>Best regards,<br/><strong>Talent Acquisition Team</strong><br/>{{company_name}}</p>
</div>`,
        placeholders: ['candidate_name', 'job_title', 'company_name', 'interview_date', 'interview_time', 'interview_mode'],
        isSystem: true,
        isActive: true,
      },
      {
        name: 'Official Job Offer Letter',
        code: 'OFFER_LETTER',
        category: 'RECRUITMENT',
        subject: 'Job Offer: {{job_title}} - {{company_name}}',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #059669; margin-top: 0;">Congratulations on Your Job Offer!</h2>
  <p>Dear <strong>{{candidate_name}}</strong>,</p>
  <p>We are delighted to extend a formal offer of employment for the <strong>{{job_title}}</strong> role at <strong>{{company_name}}</strong>.</p>
  <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 4px 0; color: #166534;"><strong>Designation:</strong> {{job_title}}</p>
    <p style="margin: 4px 0; color: #166534;"><strong>Joining Date:</strong> {{joining_date}}</p>
    <p style="margin: 4px 0; color: #166534;"><strong>Annual Compensation:</strong> {{salary}}</p>
  </div>
  <p>Please review and sign the attached agreement to accept this offer.</p>
  <br/>
  <p>Warm regards,<br/><strong>Human Resources Department</strong><br/>{{company_name}}</p>
</div>`,
        placeholders: ['candidate_name', 'job_title', 'company_name', 'joining_date', 'salary'],
        isSystem: true,
        isActive: true,
      },
      {
        name: 'Monthly Payslip Notification',
        code: 'PAYSLIP_RELEASE',
        category: 'PAYROLL',
        subject: 'Monthly Payslip Released for {{month_year}}',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #4f46e5; margin-top: 0;">Salary Payslip Published</h2>
  <p>Dear <strong>{{employee_name}}</strong>,</p>
  <p>Your salary payslip for <strong>{{month_year}}</strong> has been calculated and is available for viewing.</p>
  <p style="text-align: center; margin: 30px 0;">
    <a href="{{login_url}}" style="background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; display: inline-block;">View & Download Payslip</a>
  </p>
  <p>If you notice any discrepancy in your allowance or deductions, please contact Payroll Support.</p>
  <br/>
  <p>Sincerely,<br/><strong>Payroll & Compensation Team</strong></p>
</div>`,
        placeholders: ['employee_name', 'month_year', 'login_url'],
        isSystem: true,
        isActive: true,
      },
      {
        name: 'Corporate HR Announcement',
        code: 'ANNOUNCEMENT',
        category: 'GENERAL',
        subject: '[Announcement] {{announcement_title}}',
        body: `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
  <h2 style="color: #4f46e5; margin-top: 0;">{{announcement_title}}</h2>
  <p>Dear Team,</p>
  <div style="background-color: #f8fafc; border-left: 4px solid #4f46e5; padding: 16px; margin: 20px 0;">
    {{announcement_content}}
  </div>
  <p>Thank you for your attention.</p>
  <br/>
  <p>Best regards,<br/><strong>{{company_name}} Leadership Team</strong></p>
</div>`,
        placeholders: ['announcement_title', 'announcement_content', 'company_name'],
        isSystem: true,
        isActive: true,
      },
    ];

    for (const tmpl of defaults) {
      await (this.prisma as any).emailTemplate.upsert({
        where: { tenantId_code: { tenantId, code: tmpl.code } },
        update: {},
        create: { tenantId, ...tmpl },
      });
    }
  }

  async getEmailTemplates(tenantIdInput: string, category?: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];

    let count = await (this.prisma as any).emailTemplate.count({ where: { tenantId } });
    if (count === 0) {
      await this.seedDefaultEmailTemplates(tenantId);
    }

    const where: any = { tenantId };
    if (category && category !== 'ALL') {
      where.category = category;
    }

    return (this.prisma as any).emailTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getEmailTemplateById(tenantId: string, id: string) {
    const template = await (this.prisma as any).emailTemplate.findFirst({
      where: { id, tenantId },
    });
    if (!template) throw new NotFoundException('Email template not found');
    return template;
  }

  async createEmailTemplate(tenantId: string, dto: any) {
    const code = (dto.code || dto.name || 'CUSTOM_TEMPLATE')
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, '_');

    const existing = await (this.prisma as any).emailTemplate.findFirst({
      where: { tenantId, code },
    });

    if (existing) {
      throw new BadRequestException(`Email template with code '${code}' already exists.`);
    }

    return (this.prisma as any).emailTemplate.create({
      data: {
        tenantId,
        name: dto.name,
        code,
        category: dto.category || 'GENERAL',
        subject: dto.subject,
        body: dto.body,
        placeholders: dto.placeholders || [],
        isSystem: false,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateEmailTemplate(tenantId: string, id: string, dto: any) {
    const template = await this.getEmailTemplateById(tenantId, id);

    return (this.prisma as any).emailTemplate.update({
      where: { id: template.id },
      data: {
        name: dto.name,
        category: dto.category,
        subject: dto.subject,
        body: dto.body,
        placeholders: dto.placeholders,
        isActive: dto.isActive,
      },
    });
  }

  async deleteEmailTemplate(tenantId: string, id: string) {
    const template = await this.getEmailTemplateById(tenantId, id);

    if (template.isSystem) {
      throw new BadRequestException('Standard system email templates cannot be deleted.');
    }

    return (this.prisma as any).emailTemplate.delete({
      where: { id: template.id },
    });
  }

  async sendTestTemplateEmail(tenantId: string, id: string, dto: { recipientEmail: string }) {
    const template = await this.getEmailTemplateById(tenantId, id);
    const config = await this.getRawSmtpConfig(tenantId);

    // Mock variable replacement
    let subject = template.subject;
    let body = template.body;

    const sampleVars: Record<string, string> = {
      employee_name: 'John Doe',
      company_name: 'Acme Corporation',
      designation: 'Senior Software Engineer',
      department: 'Engineering',
      employee_id: '26ENG0042',
      login_url: 'https://hrms.acme.com/portal',
      leave_type: 'Paid Annual Leave',
      start_date: '2026-09-01',
      end_date: '2026-09-05',
      days_count: '5',
      manager_name: 'Sarah Connor',
      rejection_reason: 'Overlapping team vacation schedule during release week.',
      candidate_name: 'Alex Mercer',
      job_title: 'Full Stack Developer',
      interview_date: '2026-08-25',
      interview_time: '10:00 AM EST',
      interview_mode: 'Google Meet Video Call',
      joining_date: '2026-09-15',
      salary: '$120,000 / year',
      month_year: 'August 2026',
      announcement_title: 'Office Relocation & Work From Home Updates',
      announcement_content: 'We are expanding our main technology hub next month! Flexible remote working arrangements remain active.',
    };

    Object.entries(sampleVars).forEach(([key, val]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      subject = subject.replace(regex, val);
      body = body.replace(regex, val);
    });

    const secure = config.encryption === 'SSL' || config.port === 465;

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure,
      auth: config.username ? { user: config.username, pass: config.password } : undefined,
      tls: { rejectUnauthorized: false },
    });

    try {
      const info = await transporter.sendMail({
        from: `"${config.fromName}" <${config.fromEmail}>`,
        to: dto.recipientEmail,
        subject: `[TEST PREVIEW] ${subject}`,
        html: body,
      });

      return {
        success: true,
        message: `Template preview email successfully sent to ${dto.recipientEmail}`,
        messageId: info.messageId,
      };
    } catch (err: any) {
      throw new BadRequestException(`Email Dispatch Failed: ${err.message}`);
    }
  }

  async sendEmailToRecipient(
    tenantIdInput: string,
    dto: {
      recipientEmail: string;
      recipientName?: string;
      templateId?: string;
      subject: string;
      body: string;
      variables?: Record<string, string>;
      cc?: string;
    },
  ) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) throw new BadRequestException('Invalid tenant ID.');

    if (!dto.recipientEmail || !dto.recipientEmail.includes('@')) {
      throw new BadRequestException('A valid recipient email address is required.');
    }

    if (!dto.subject || !dto.subject.trim()) {
      throw new BadRequestException('Email subject cannot be empty.');
    }

    if (!dto.body || !dto.body.trim()) {
      throw new BadRequestException('Email body cannot be empty.');
    }

    const config = await this.getRawSmtpConfig(tenantId);
    if (!config || !config.host) {
      throw new BadRequestException(
        'SMTP mail server configuration is not set up. Please configure SMTP in Company Settings to send emails.',
      );
    }

    let finalSubject = dto.subject;
    let finalBody = dto.body;

    if (dto.variables && typeof dto.variables === 'object') {
      Object.entries(dto.variables).forEach(([key, val]) => {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        finalSubject = finalSubject.replace(regex, String(val ?? ''));
        finalBody = finalBody.replace(regex, String(val ?? ''));
      });
    }

    const secure = config.encryption === 'SSL' || config.port === 465;

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure,
      auth: config.username ? { user: config.username, pass: config.password } : undefined,
      tls: { rejectUnauthorized: false },
    });

    const fromAddress = config.fromEmail || 'no-reply@company.com';
    const fromName = config.fromName || 'HR Operations';
    const toAddress = dto.recipientName ? `"${dto.recipientName}" <${dto.recipientEmail}>` : dto.recipientEmail;

    try {
      const info = await transporter.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to: toAddress,
        cc: dto.cc || undefined,
        subject: finalSubject,
        html: finalBody,
      });

      return {
        success: true,
        message: `Email successfully sent to ${dto.recipientEmail}`,
        messageId: info.messageId,
        recipient: dto.recipientEmail,
        subject: finalSubject,
        sentAt: new Date().toISOString(),
      };
    } catch (err: any) {
      if ((err.code === 'ETIMEDOUT' || err.message?.includes('timeout')) && config.port === 587) {
        try {
          const fallbackTransporter = nodemailer.createTransport({
            host: config.host,
            port: 465,
            secure: true,
            auth: config.username ? { user: config.username, pass: config.password } : undefined,
            tls: { rejectUnauthorized: false },
          });

          const info = await fallbackTransporter.sendMail({
            from: `"${fromName}" <${fromAddress}>`,
            to: toAddress,
            cc: dto.cc || undefined,
            subject: finalSubject,
            html: finalBody,
          });

          return {
            success: true,
            message: `Email successfully sent to ${dto.recipientEmail} (via Port 465 SSL fallback)`,
            messageId: info.messageId,
            recipient: dto.recipientEmail,
            subject: finalSubject,
            sentAt: new Date().toISOString(),
          };
        } catch (fallbackErr: any) {
          throw new BadRequestException(
            `Email Dispatch Failed: ${err.message}. Port 465 fallback also failed: ${fallbackErr.message}`,
          );
        }
      }

      throw new BadRequestException(`Email Dispatch Failed: ${err.message}`);
    }
  }

  // ─── 17. Onboarding Tasks ──────────────────────────────────────────────────
  async getOnboardingTasks(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.onboardingTask.findMany({
      where: { tenantId },
      include: { employee: { select: { id: true, firstName: true, lastName: true, employeeId: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createOnboardingTask(tenantId: string, dto: any) {
    return this.prisma.onboardingTask.create({
      data: {
        tenantId,
        employeeId: isUuid(dto.employeeId) ? dto.employeeId : null,
        title: dto.title,
        category: dto.category || 'General',
        assigneeRole: dto.assigneeRole || 'HR',
        dueDays: Number(dto.dueDays) || 7,
        status: dto.status || 'Pending',
      },
    });
  }

  async updateOnboardingTask(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.onboardingTask, id, tenantId, 'OnboardingTask');
    return this.prisma.onboardingTask.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.assigneeRole !== undefined ? { assigneeRole: dto.assigneeRole } : {}),
        ...(dto.dueDays !== undefined ? { dueDays: Number(dto.dueDays) } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
  }

  async deleteOnboardingTask(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.onboardingTask, id, tenantId, 'OnboardingTask');
    return this.prisma.onboardingTask.delete({ where: { id } });
  }

  // ─── 18. Training Courses ──────────────────────────────────────────────────
  async getTrainingCourses(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.trainingCourse.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTrainingCourse(tenantId: string, dto: any) {
    return this.prisma.trainingCourse.create({
      data: {
        tenantId,
        title: dto.title,
        category: dto.category || 'Compliance',
        durationHours: Number(dto.durationHours) || 1,
        instructor: dto.instructor || null,
        enrolledCount: Number(dto.enrolledCount) || 0,
        completionRate: Number(dto.completionRate) || 0,
        status: dto.status || 'Active',
      },
    });
  }

  async updateTrainingCourse(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.trainingCourse, id, tenantId, 'TrainingCourse');
    return this.prisma.trainingCourse.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.durationHours !== undefined ? { durationHours: Number(dto.durationHours) } : {}),
        ...(dto.instructor !== undefined ? { instructor: dto.instructor } : {}),
        ...(dto.enrolledCount !== undefined ? { enrolledCount: Number(dto.enrolledCount) } : {}),
        ...(dto.completionRate !== undefined ? { completionRate: Number(dto.completionRate) } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
  }

  async deleteTrainingCourse(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.trainingCourse, id, tenantId, 'TrainingCourse');
    return this.prisma.trainingCourse.delete({ where: { id } });
  }

  // ─── 19. Approval Workflows ────────────────────────────────────────────────
  async getApprovalWorkflows(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.approvalWorkflow.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createApprovalWorkflow(tenantId: string, dto: any) {
    return this.prisma.approvalWorkflow.create({
      data: {
        tenantId,
        name: dto.name,
        module: dto.module || 'Leave',
        steps: Array.isArray(dto.steps) ? dto.steps : [],
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateApprovalWorkflow(tenantId: string, id: string, dto: any) {
    await this.ensureInTenant(this.prisma.approvalWorkflow, id, tenantId, 'ApprovalWorkflow');
    return this.prisma.approvalWorkflow.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.module !== undefined ? { module: dto.module } : {}),
        ...(dto.steps !== undefined ? { steps: dto.steps } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async deleteApprovalWorkflow(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.approvalWorkflow, id, tenantId, 'ApprovalWorkflow');
    return this.prisma.approvalWorkflow.delete({ where: { id } });
  }

  // ─── 20. Statutory / Bank PII (AES-256-GCM Encrypted) ──────────────────────
  async updateEmployeeStatutory(
    tenantId: string,
    id: string,
    actorUserId: string,
    dto: {
      pan?: string;
      uan?: string;
      aadhaarLast4?: string;
      bankAccountNumber?: string;
      ifscCode?: string;
      bankName?: string;
      probationEndDate?: string;
      contractEndDate?: string;
      visaExpiryDate?: string;
    },
  ) {
    await this.ensureInTenant(this.prisma.employee, id, tenantId, 'Employee');

    const updateData: any = {};

    if (dto.pan !== undefined && dto.pan.trim() !== '') {
      const pan = dto.pan.trim().toUpperCase();
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
        throw new BadRequestException('Invalid India PAN format (expected e.g. ABCDE1234F).');
      }
      updateData.panEncrypted = JSON.stringify(this.encryptionService.encrypt(pan));
      updateData.panMasked = `${pan.slice(0, 2)}*****${pan.slice(-2)}`;
    }

    if (dto.uan !== undefined && dto.uan.trim() !== '') {
      const uan = dto.uan.trim();
      if (!/^\d{12}$/.test(uan)) {
        throw new BadRequestException('Invalid UAN format (expected 12 digits).');
      }
      updateData.uan = uan;
    }

    if (dto.aadhaarLast4 !== undefined && dto.aadhaarLast4.trim() !== '') {
      const a4 = dto.aadhaarLast4.trim();
      if (!/^\d{4}$/.test(a4)) {
        throw new BadRequestException('Aadhaar Last 4 must be exactly 4 digits.');
      }
      updateData.aadhaarLast4 = a4;
    }

    if (dto.bankAccountNumber !== undefined && dto.bankAccountNumber.trim() !== '') {
      const acct = dto.bankAccountNumber.trim();
      if (!/^\d{9,18}$/.test(acct)) {
        throw new BadRequestException('Invalid Bank Account Number (expected 9–18 digits).');
      }
      updateData.bankAccountEncrypted = JSON.stringify(this.encryptionService.encrypt(acct));
      updateData.bankAccountMasked = `******${acct.slice(-4)}`;
    }

    if (dto.ifscCode !== undefined && dto.ifscCode.trim() !== '') {
      const ifsc = dto.ifscCode.trim().toUpperCase();
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        throw new BadRequestException('Invalid IFSC code format (expected e.g. HDFC0001234).');
      }
      updateData.ifscCode = ifsc;
    }

    if (dto.bankName !== undefined) updateData.bankName = dto.bankName.trim();
    if (dto.probationEndDate !== undefined) {
      updateData.probationEndDate = dto.probationEndDate ? new Date(dto.probationEndDate) : null;
    }
    if (dto.contractEndDate !== undefined) {
      updateData.contractEndDate = dto.contractEndDate ? new Date(dto.contractEndDate) : null;
    }
    if (dto.visaExpiryDate !== undefined) {
      updateData.visaExpiryDate = dto.visaExpiryDate ? new Date(dto.visaExpiryDate) : null;
    }

    const updated = await this.prisma.employee.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        panMasked: true,
        uan: true,
        aadhaarLast4: true,
        bankAccountMasked: true,
        ifscCode: true,
        bankName: true,
        probationEndDate: true,
        contractEndDate: true,
        visaExpiryDate: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId,
        userId: actorUserId,
        action: 'EMPLOYEE_STATUTORY_UPDATED',
        resource: 'Employee',
        resourceId: id,
        newValues: { fieldsUpdated: Object.keys(updateData) },
        correlationId: `stat-${Date.now()}`,
      },
    }).catch(() => {});

    return updated;
  }

  async revealEmployeeStatutory(tenantId: string, id: string, actorUserId: string) {
    const emp: any = await this.ensureInTenant(this.prisma.employee, id, tenantId, 'Employee');

    const safeDecrypt = (raw?: string | null) => {
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw);
        return this.encryptionService.decrypt(parsed.cipherText, parsed.iv, parsed.tag);
      } catch {
        return null;
      }
    };

    await this.prisma.auditLog.create({
      data: {
        tenantId,
        userId: actorUserId,
        action: 'EMPLOYEE_PII_REVEAL',
        resource: 'Employee',
        resourceId: id,
        newValues: { employeeCode: emp.employeeId },
        correlationId: `pii-${Date.now()}`,
      },
    }).catch(() => {});

    return {
      pan: safeDecrypt(emp.panEncrypted),
      bankAccountNumber: safeDecrypt(emp.bankAccountEncrypted),
      uan: emp.uan || null,
      aadhaarLast4: emp.aadhaarLast4 || null,
      ifscCode: emp.ifscCode || null,
      bankName: emp.bankName || null,
    };
  }

  // ─── 21. Bulk Employee CSV Import ──────────────────────────────────────────
  async bulkImportEmployees(
    tenantId: string,
    rows: Array<{
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      salary?: number | string;
      departmentName?: string;
      designationTitle?: string;
      pan?: string;
      uan?: string;
      ifscCode?: string;
    }>,
    dryRun = false,
  ) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException('No employee rows provided for import.');
    }

    const [departments, designations, existingUsers] = await Promise.all([
      this.prisma.department.findMany({ where: { tenantId } }),
      this.prisma.designation.findMany({ where: { tenantId } }),
      this.prisma.user.findMany({ where: { tenantId }, select: { email: true } }),
    ]);

    const deptMap = new Map(departments.map((d) => [d.name.toLowerCase(), d.id]));
    const desigMap = new Map(designations.map((d) => [d.title.toLowerCase(), d.id]));
    const existingEmails = new Set(existingUsers.map((u) => u.email.toLowerCase()));

    const errors: Array<{ row: number; email: string; reason: string }> = [];
    const validRows: any[] = [];

    rows.forEach((row, idx) => {
      const rowNum = idx + 1;
      const email = (row.email || '').trim().toLowerCase();
      const firstName = (row.firstName || '').trim();
      const lastName = (row.lastName || '').trim();

      if (!firstName || !lastName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push({ row: rowNum, email: email || '(missing)', reason: 'Missing or invalid firstName, lastName, or email' });
        return;
      }
      if (existingEmails.has(email)) {
        errors.push({ row: rowNum, email, reason: 'Email already exists in tenant' });
        return;
      }
      if (row.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(row.pan.trim().toUpperCase())) {
        errors.push({ row: rowNum, email, reason: 'Invalid PAN format' });
        return;
      }
      if (row.uan && !/^\d{12}$/.test(row.uan.trim())) {
        errors.push({ row: rowNum, email, reason: 'Invalid UAN (expected 12 digits)' });
        return;
      }
      if (row.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(row.ifscCode.trim().toUpperCase())) {
        errors.push({ row: rowNum, email, reason: 'Invalid IFSC code' });
        return;
      }

      existingEmails.add(email);
      validRows.push({
        firstName,
        lastName,
        email,
        phone: row.phone?.trim() || null,
        salary: row.salary ? Number(row.salary) || 0 : 0,
        departmentId: row.departmentName ? deptMap.get(row.departmentName.trim().toLowerCase()) : undefined,
        designationId: row.designationTitle ? desigMap.get(row.designationTitle.trim().toLowerCase()) : undefined,
        pan: row.pan?.trim().toUpperCase(),
        uan: row.uan?.trim(),
        ifscCode: row.ifscCode?.trim().toUpperCase(),
      });
    });

    if (dryRun) {
      return {
        dryRun: true,
        totalRows: rows.length,
        validCount: validRows.length,
        errorCount: errors.length,
        errors,
      };
    }

    let createdCount = 0;
    for (const vr of validRows) {
      const created = await this.createEmployee(tenantId, vr);
      if (vr.pan || vr.uan || vr.ifscCode) {
        await this.updateEmployeeStatutory(tenantId, created.id, created.userId || tenantId, {
          pan: vr.pan,
          uan: vr.uan,
          ifscCode: vr.ifscCode,
        });
      }
      createdCount++;
    }

    return {
      dryRun: false,
      totalRows: rows.length,
      createdCount,
      skippedCount: errors.length,
      errors,
    };
  }

  // ─── 22. Expiry Alerts (Docs, Probation, Contract, Visa) ───────────────────
  async getExpiryAlerts(tenantIdInput: string, days = 30) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];

    const now = new Date();
    const cutoff = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const [docs, emps] = await Promise.all([
      this.prisma.employeeDocument.findMany({
        where: {
          tenantId,
          deletedAt: null,
          expiresAt: { not: null, lte: cutoff },
        },
        include: { employee: { select: { id: true, firstName: true, lastName: true, employeeId: true } } },
        orderBy: { expiresAt: 'asc' },
        take: 50,
      }),
      this.prisma.employee.findMany({
        where: {
          tenantId,
          status: { in: ['Active', 'OnLeave'] },
          OR: [
            { probationEndDate: { not: null, lte: cutoff } },
            { contractEndDate: { not: null, lte: cutoff } },
            { visaExpiryDate: { not: null, lte: cutoff } },
          ],
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeId: true,
          probationEndDate: true,
          contractEndDate: true,
          visaExpiryDate: true,
        },
        take: 50,
      }),
    ]);

    const alerts: any[] = [];
    for (const d of docs) {
      alerts.push({
        id: `doc-${d.id}`,
        type: 'Document',
        title: `${d.title} (${d.category})`,
        employeeName: `${d.employee.firstName} ${d.employee.lastName}`,
        employeeId: d.employeeId,
        expiryDate: d.expiresAt,
        isExpired: d.expiresAt ? new Date(d.expiresAt) < now : false,
      });
    }
    for (const e of emps) {
      const checks: Array<{ label: string; date: Date | null }> = [
        { label: 'Probation End', date: e.probationEndDate },
        { label: 'Contract Expiry', date: e.contractEndDate },
        { label: 'Visa / Work Permit Expiry', date: e.visaExpiryDate },
      ];
      for (const c of checks) {
        if (c.date && c.date <= cutoff) {
          alerts.push({
            id: `emp-${e.id}-${c.label}`,
            type: c.label,
            title: `${c.label} — ${e.firstName} ${e.lastName}`,
            employeeName: `${e.firstName} ${e.lastName}`,
            employeeId: e.id,
            expiryDate: c.date,
            isExpired: c.date < now,
          });
        }
      }
    }

    return alerts.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  }

  // ─── 23. Digital Offer / Appointment / Relieving Letters (PDF) ───────────────
  async generateEmployeeLetter(
    tenantId: string,
    id: string,
    actorUserId: string,
    type: 'OFFER_LETTER' | 'APPOINTMENT_LETTER' | 'RELIEVING_LETTER',
  ) {
    const emp: any = await this.prisma.employee.findFirst({
      where: { id, tenantId },
      include: { department: true, designation: true },
    });
    if (!emp) {
      throw new NotFoundException(`Employee with ID ${id} not found.`);
    }

    const branding = await this.getTenantBranding(tenantId);
    const companyName = branding?.companyName || 'Rostryx Enterprise';
    const currency = branding?.currencySymbol || '$';
    const fullName = `${emp.firstName} ${emp.lastName}`;
    const titleMap: Record<string, string> = {
      OFFER_LETTER: 'OFFICIAL OFFER OF EMPLOYMENT',
      APPOINTMENT_LETTER: 'LETTER OF APPOINTMENT',
      RELIEVING_LETTER: 'EXPERIENCE & RELIEVING LETTER',
    };
    const letterTitle = titleMap[type] || 'OFFICIAL HR LETTER';
    const today = new Date().toISOString().split('T')[0];

    const lines: string[] = [
      `Organization: ${companyName}`,
      `Date: ${today}`,
      `Employee: ${fullName} (${emp.employeeId})`,
      `Department: ${emp.department?.name || 'General'} | Designation: ${emp.designation?.title || 'Specialist'}`,
      '----------------------------------------------------------------------',
    ];

    if (type === 'OFFER_LETTER') {
      lines.push(
        `Dear ${emp.firstName},`,
        `We are pleased to offer you the position of ${emp.designation?.title || 'Specialist'} at ${companyName}.`,
        `Annual Compensation (CTC): ${currency}${(emp.salary || 0).toLocaleString()}`,
        `Joining Date: ${new Date(emp.joiningDate).toISOString().split('T')[0]}`,
      );
    } else if (type === 'APPOINTMENT_LETTER') {
      lines.push(
        `Dear ${emp.firstName},`,
        `This confirms your formal appointment as ${emp.designation?.title || 'Specialist'} in ${emp.department?.name || 'General'}.`,
        `Effective Joining Date: ${new Date(emp.joiningDate).toISOString().split('T')[0]}`,
        `You are governed by the employment policies and NDA of ${companyName}.`,
      );
    } else {
      lines.push(
        `To Whom It May Concern,`,
        `This certifies that ${fullName} (${emp.employeeId}) was employed with ${companyName}`,
        `from ${new Date(emp.joiningDate).toISOString().split('T')[0]} to ${emp.lastWorkingDay ? new Date(emp.lastWorkingDay).toISOString().split('T')[0] : today}.`,
        `They have been relieved of their duties in good standing.`,
      );
    }
    lines.push('----------------------------------------------------------------------', `Authorized Signatory, ${companyName}`);

    const pdfBuffer = buildSimplePdfBuffer(letterTitle, lines);
    const fileName = `${type.toLowerCase()}_${emp.employeeId}_${Date.now()}.pdf`;
    const storagePath = `tenants/${tenantId}/employee-documents/${emp.id}/${fileName}`;
    await this.storageProvider.uploadFile(pdfBuffer, storagePath, 'application/pdf');
    const fileUrl = normalizeFileUrl(await this.storageProvider.getPresignedUrl(storagePath));

    const doc = await this.prisma.employeeDocument.create({
      data: {
        tenantId,
        employeeId: emp.id,
        title: `${titleMap[type]} - ${fullName}`,
        category: type === 'RELIEVING_LETTER' ? 'EXIT' : 'ONBOARDING',
        subCategory: type,
        fileUrl,
        fileName,
        fileSize: `${Math.max(1, Math.round(pdfBuffer.length / 1024))} KB`,
        mimeType: 'application/pdf',
        confidentialityLevel: 'EMPLOYEE_VISIBLE',
        verificationStatus: 'VERIFIED',
        acknowledgmentStatus: 'PENDING_ACK',
        issuedAt: new Date(),
        uploadedById: actorUserId,
      },
    });

    return doc;
  }

  // ─── 24. Full & Final (F&F) Exit Clearance Tracker ─────────────────────────
  async getExitClearances(tenantId: string, employeeId: string) {
    await this.ensureInTenant(this.prisma.employee, employeeId, tenantId, 'Employee');
    return this.prisma.exitClearance.findMany({
      where: { tenantId, employeeId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createExitClearance(
    tenantId: string,
    employeeId: string,
    dto: { department?: string; remarks?: string },
  ) {
    await this.ensureInTenant(this.prisma.employee, employeeId, tenantId, 'Employee');
    return this.prisma.exitClearance.create({
      data: {
        tenantId,
        employeeId,
        department: dto.department || 'IT',
        remarks: dto.remarks || null,
        status: 'Pending',
      },
    });
  }

  async updateExitClearance(
    tenantId: string,
    clearanceId: string,
    actorUserId: string,
    dto: { status?: string; remarks?: string },
  ) {
    await this.ensureInTenant(this.prisma.exitClearance, clearanceId, tenantId, 'ExitClearance');
    return this.prisma.exitClearance.update({
      where: { id: clearanceId },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.remarks !== undefined ? { remarks: dto.remarks } : {}),
        ...(dto.status === 'Cleared' ? { clearedById: actorUserId, clearedAt: new Date() } : {}),
      },
    });
  }

  // ─── 25. Biometric / IoT Device Sync ───────────────────────────────────────
  async getBiometricDevices(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.biometricDevice.findMany({
      where: { tenantId },
      select: {
        id: true,
        name: true,
        serialNumber: true,
        apiKeyMask: true,
        branchId: true,
        branch: { select: { id: true, name: true } },
        lastSyncAt: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createBiometricDevice(tenantId: string, dto: { name: string; serialNumber: string; branchId?: string }) {
    const rawKey = `rtx_bio_${crypto.randomBytes(20).toString('hex')}`;
    const apiKeyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const apiKeyMask = `rtx_bio_****${rawKey.slice(-4)}`;

    const device = await this.prisma.biometricDevice.create({
      data: {
        tenantId,
        branchId: isUuid(dto.branchId) ? dto.branchId : null,
        name: dto.name,
        serialNumber: dto.serialNumber,
        apiKeyHash,
        apiKeyMask,
        isActive: true,
      },
    });

    return {
      id: device.id,
      name: device.name,
      serialNumber: device.serialNumber,
      apiKeyMask: device.apiKeyMask,
      rawApiKey: rawKey,
      createdAt: device.createdAt,
    };
  }

  async deleteBiometricDevice(tenantId: string, id: string) {
    await this.ensureInTenant(this.prisma.biometricDevice, id, tenantId, 'BiometricDevice');
    return this.prisma.biometricDevice.delete({ where: { id } });
  }

  async ingestBiometricPunch(
    deviceKey: string,
    dto: { employeeCode: string; punchTimeIso?: string; direction?: 'IN' | 'OUT' },
  ) {
    if (!deviceKey) {
      throw new BadRequestException('x-device-key header is required.');
    }
    const keyHash = crypto.createHash('sha256').update(deviceKey.trim()).digest('hex');
    const device = await this.prisma.biometricDevice.findFirst({
      where: { apiKeyHash: keyHash, isActive: true },
    });
    if (!device) {
      throw new NotFoundException('Invalid or inactive biometric device key.');
    }

    const emp = await this.prisma.employee.findFirst({
      where: { tenantId: device.tenantId, employeeId: dto.employeeCode, status: { in: ['Active', 'OnLeave'] } },
    });
    if (!emp) {
      throw new NotFoundException(`Active employee ${dto.employeeCode} not found for this tenant.`);
    }

    const punchDate = dto.punchTimeIso ? new Date(dto.punchTimeIso) : new Date();
    const dateStr = punchDate.toISOString().split('T')[0];
    const timeStr = punchDate.toTimeString().slice(0, 5);
    const punchIso = punchDate.toISOString();

    let attendance: any = await this.prisma.attendance.findFirst({
      where: { tenantId: device.tenantId, employeeId: emp.id, date: dateStr },
    });

    if (!attendance) {
      attendance = await this.prisma.attendance.create({
        data: {
          tenantId: device.tenantId,
          employeeId: emp.id,
          date: dateStr,
          checkIn: timeStr,
          status: 'Present',
          currentStatus: dto.direction === 'OUT' ? 'CLOCKED_OUT' : 'CLOCKED_IN',
          geoStatus: 'BIOMETRIC_DEVICE',
          sessions: [{ id: `bio-${punchDate.getTime()}`, checkIn: timeStr, checkInIso: punchIso, checkOut: null, durationMinutes: 0 }],
        },
      });
    } else {
      const sessions: any[] = Array.isArray(attendance.sessions) ? attendance.sessions : [];
      const duplicate = sessions.some((s) => s.checkInIso === punchIso || s.checkOutIso === punchIso);
      if (!duplicate) {
        if (dto.direction === 'OUT' || attendance.currentStatus === 'CLOCKED_IN') {
          const updatedSessions = sessions.map((s, idx) =>
            idx === sessions.length - 1 && !s.checkOut
              ? { ...s, checkOut: timeStr, checkOutIso: punchIso }
              : s,
          );
          attendance = await this.prisma.attendance.update({
            where: { id: attendance.id },
            data: { checkOut: timeStr, currentStatus: 'CLOCKED_OUT', sessions: updatedSessions },
          });
        } else {
          const updatedSessions = [...sessions, { id: `bio-${punchDate.getTime()}`, checkIn: timeStr, checkInIso: punchIso, checkOut: null, durationMinutes: 0 }];
          attendance = await this.prisma.attendance.update({
            where: { id: attendance.id },
            data: { checkIn: attendance.checkIn || timeStr, currentStatus: 'CLOCKED_IN', sessions: updatedSessions },
          });
        }
      }
    }

    await this.prisma.biometricDevice.update({
      where: { id: device.id },
      data: { lastSyncAt: new Date() },
    });

    return { success: true, device: device.name, employeeCode: emp.employeeId, attendanceId: attendance.id };
  }

  // ─── 26. Regularization Requests (HR Approval) ─────────────────────────────
  async getRegularizationRequests(tenantIdInput: string) {
    const tenantId = await this.getValidTenantId(tenantIdInput);
    if (!tenantId) return [];
    return this.prisma.regularizationRequest.findMany({
      where: { tenantId },
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeId: true, department: { select: { name: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async reviewRegularizationRequest(
    tenantId: string,
    requestId: string,
    actorUserId: string,
    status: 'Approved' | 'Rejected',
  ) {
    const reqRecord: any = await this.ensureInTenant(
      this.prisma.regularizationRequest,
      requestId,
      tenantId,
      'RegularizationRequest',
    );

    const updated = await this.prisma.regularizationRequest.update({
      where: { id: requestId },
      data: { status, reviewedById: actorUserId, reviewedAt: new Date() },
    });

    if (status === 'Approved') {
      const existingAtt = reqRecord.attendanceId
        ? await this.prisma.attendance.findFirst({ where: { id: reqRecord.attendanceId, tenantId } })
        : await this.prisma.attendance.findFirst({ where: { tenantId, employeeId: reqRecord.employeeId, date: reqRecord.date } });

      if (existingAtt) {
        await this.prisma.attendance.update({
          where: { id: existingAtt.id },
          data: {
            regularized: true,
            status: 'Present',
            ...(reqRecord.requestedCheckIn ? { checkIn: reqRecord.requestedCheckIn } : {}),
            ...(reqRecord.requestedCheckOut ? { checkOut: reqRecord.requestedCheckOut } : {}),
          },
        });
      } else {
        await this.prisma.attendance.create({
          data: {
            tenantId,
            employeeId: reqRecord.employeeId,
            date: reqRecord.date,
            checkIn: reqRecord.requestedCheckIn || '09:00',
            checkOut: reqRecord.requestedCheckOut || '18:00',
            status: 'Present',
            currentStatus: 'CLOCKED_OUT',
            regularized: true,
          },
        });
      }
    }

    return updated;
  }
}

