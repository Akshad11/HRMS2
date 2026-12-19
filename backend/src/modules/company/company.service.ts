import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as bcrypt from 'bcrypt';
import * as nodemailer from 'nodemailer';
import { isUuid } from '../../shared/utils/uuid.util';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: DatabaseService) { }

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

      return {
        ...emp,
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
      data: { tenantId, name: dto.name, city: dto.city, country: dto.country || 'USA', isHeadquarters: dto.isHeadquarters || false },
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
      orderBy: { date: 'asc' },
    });
  }

  async createHoliday(tenantId: string, dto: any) {
    return this.prisma.holiday.create({
      data: { tenantId, title: dto.title, date: dto.date, isMandatory: dto.isMandatory ?? true },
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

  // ─── 7. Payroll Engine ───────────────────────────────────────────────────
  async getPayrollConfig(tenantId: string) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      return {
        basicPercentage: 50,
        hraPercentage: 30,
        pfEnabled: true,
        esiEnabled: true,
        taxSlabType: 'New Regime',
        payCycleDay: 30,
      };
    }
    return this.prisma.payrollConfig.upsert({
      where: { tenantId: validTenantId },
      update: {},
      create: { tenantId: validTenantId, basicPercentage: 50, hraPercentage: 30, pfEnabled: true, esiEnabled: true },
    });
  }

  async updatePayrollConfig(tenantId: string, dto: any) {
    const validTenantId = await this.getValidTenantId(tenantId);
    if (!validTenantId) {
      throw new BadRequestException('Valid Tenant ID is required');
    }
    return this.prisma.payrollConfig.upsert({
      where: { tenantId: validTenantId },
      update: dto,
      create: { tenantId: validTenantId, ...dto },
    });
  }

  async runPayroll(tenantId: string, month: string = 'July 2026') {
    const [employees, config, branding] = await Promise.all([
      this.prisma.employee.findMany({
        where: { tenantId, status: 'Active' },
        include: { department: true, designation: true },
      }),
      this.getPayrollConfig(tenantId),
      this.getTenantBranding(tenantId),
    ]);

    const currencySymbol = branding?.currencySymbol || '$';
    const basicPct = (config?.basicPercentage ?? 50) / 100;
    const hraPct = (config?.hraPercentage ?? 30) / 100;
    const specialPct = Math.max(0, 1 - basicPct - hraPct);
    const pfEnabled = config?.pfEnabled ?? true;

    const computed = employees.map((emp) => {
      const baseSalary = emp.salary || 75000;
      const basic = Math.round(baseSalary * basicPct);
      const hra = Math.round(baseSalary * hraPct);
      const specialAllowance = Math.round(baseSalary * specialPct);
      const grossSalary = basic + hra + specialAllowance;

      const pfDeduction = pfEnabled ? Math.round(basic * 0.12) : 0;
      const taxDeduction = Math.round(grossSalary * 0.1);
      const totalDeductions = pfDeduction + taxDeduction;
      const netSalary = grossSalary - totalDeductions;

      return {
        emp,
        baseSalary,
        basic,
        hra,
        specialAllowance,
        grossSalary,
        pfDeduction,
        taxDeduction,
        totalDeductions,
        netSalary,
      };
    });

    const totalGross = computed.reduce((sum, item) => sum + item.grossSalary, 0);
    const totalDeductions = computed.reduce((sum, item) => sum + item.totalDeductions, 0);
    const totalNet = computed.reduce((sum, item) => sum + item.netSalary, 0);
    const processedDate = new Date().toISOString().split('T')[0];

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
            grossSalary: c.grossSalary,
            pfDeduction: c.pfDeduction,
            taxDeduction: c.taxDeduction,
            netPay: c.netSalary,
            status: 'Paid',
          })),
        },
      },
    });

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
      baseSalary: c.baseSalary,
      basic: c.basic,
      hra: c.hra,
      specialAllowance: c.specialAllowance,
      grossSalary: c.grossSalary,
      pfDeduction: c.pfDeduction,
      taxDeduction: c.taxDeduction,
      totalDeductions: c.totalDeductions,
      netSalary: c.netSalary,
      status: 'Processed',
      processedDate,
    }));

    return {
      runId: run.id,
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
    const currencySymbol = branding?.currencySymbol || '$';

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
        grossSalary: p.grossSalary,
        pfDeduction: p.pfDeduction,
        taxDeduction: p.taxDeduction,
        totalDeductions: p.pfDeduction + p.taxDeduction,
        netSalary: p.netPay,
        status: p.status,
        processedDate: p.createdAt.toISOString().split('T')[0],
      })),
    }));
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
    const totalEmployees = await this.prisma.employee.count({ where: { tenantId } });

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
}

