import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: DatabaseService) { }

  // ─── 1. Dashboard & Stats ──────────────────────────────────────────────────
  async getDashboardStats(tenantId: string) {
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

    return {
      totalEmployees,
      presentToday,
      lateToday,
      onLeaveToday,
      openJobs,
      pendingApprovals,
      attendanceRate: totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 100,
    };
  }

  // ─── 2. Employees ─────────────────────────────────────────────────────────
  async getEmployees(tenantId: string) {
    const todayStr = new Date().toISOString().split('T')[0];
    const query: any = {
      where: { tenantId },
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

  async createEmployee(tenantId: string, dto: any) {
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
      userId: userId || null,
      employeeId: finalEmployeeId,
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : new Date(),
      departmentId: dto.departmentId || null,
      designationId: dto.designationId || null,
      branchId: dto.branchId || null,
      managerId: dto.managerId || null,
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

  async resetEmployeePassword(tenantId: string, employeeId: string, newPassword: string) {
    if (!newPassword || newPassword.trim().length < 6) {
      throw new BadRequestException('New password must be at least 6 characters.');
    }

    const employee = await (this.prisma.employee as any).findFirst({
      where: { id: employeeId, tenantId },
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

  async getEmployeeById(tenantId: string, id: string) {
    const query: any = {
      where: { id, tenantId },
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
    const existingEmployee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!existingEmployee) {
      throw new NotFoundException(`Employee with ID ${id} not found.`);
    }

    const updateData: any = {
      ...(dto.firstName && { firstName: dto.firstName }),
      ...(dto.lastName && { lastName: dto.lastName }),
      ...(dto.email && { email: dto.email }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.departmentId !== undefined && { departmentId: dto.departmentId || null }),
      ...(dto.designationId !== undefined && { designationId: dto.designationId || null }),
      ...(dto.branchId !== undefined && { branchId: dto.branchId || null }),
      ...(dto.managerId !== undefined && { managerId: dto.managerId || null }),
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

    // Automatically sync email update to User table if email changed and user account exists
    if (dto.email && dto.email.trim() && dto.email.trim().toLowerCase() !== existingEmployee.email.trim().toLowerCase()) {
      const newEmail = dto.email.trim().toLowerCase();
      let targetUserId = existingEmployee.userId;

      if (!targetUserId) {
        const userByOldEmail = await this.prisma.user.findFirst({
          where: { email: { equals: existingEmployee.email, mode: 'insensitive' } },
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

  async deleteEmployee(tenantId: string, id: string) {
    return this.prisma.employee.delete({
      where: { id },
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
  async getDepartments(tenantId: string) {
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
    return (this.prisma.department as any).update({
      where: { id },
      data: { permissions },
    });
  }

  async deleteDepartment(tenantId: string, id: string) {
    return this.prisma.department.delete({
      where: { id },
    });
  }

  async getDesignations(tenantId: string) {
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
    return this.prisma.designation.delete({
      where: { id },
    });
  }

  async getBranches(tenantId: string) {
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
    return this.prisma.branch.delete({
      where: { id },
    });
  }

  // ─── 4. Attendance ────────────────────────────────────────────────────────
  async getAttendances(tenantId: string) {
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
  async getLeaveRequests(tenantId: string) {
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

  async getLeaveAllocations(tenantId: string, employeeId?: string) {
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

  async getHolidays(tenantId: string) {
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
    return this.prisma.holiday.delete({ where: { id } });
  }

  // ─── 6. Shifts ─────────────────────────────────────────────────────────────
  async getShifts(tenantId: string) {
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
    return this.prisma.shift.delete({
      where: { id },
    });
  }

  async assignShiftToEmployee(tenantId: string, employeeId: string, shiftId: string | null) {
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
    let config = await this.prisma.payrollConfig.findUnique({ where: { tenantId } });
    if (!config) {
      config = await this.prisma.payrollConfig.create({
        data: { tenantId, basicPercentage: 50, hraPercentage: 30, pfEnabled: true, esiEnabled: true },
      });
    }
    return config;
  }

  async updatePayrollConfig(tenantId: string, dto: any) {
    return this.prisma.payrollConfig.upsert({
      where: { tenantId },
      update: dto,
      create: { tenantId, ...dto },
    });
  }

  async runPayroll(tenantId: string, month: string = 'July 2026') {
    const employees = await this.prisma.employee.findMany({
      where: { tenantId, status: 'Active' },
      include: { department: true, designation: true },
    });

    const branding = await this.getTenantBranding(tenantId);
    const currencySymbol = branding?.currencySymbol || '$';

    const payslips = employees.map((emp) => {
      const baseSalary = emp.salary || 75000;
      const basic = Math.round(baseSalary * 0.5);
      const hra = Math.round(baseSalary * 0.3);
      const specialAllowance = Math.round(baseSalary * 0.2);
      const grossSalary = basic + hra + specialAllowance;

      const pfDeduction = Math.round(basic * 0.12);
      const taxDeduction = Math.round(grossSalary * 0.10);
      const totalDeductions = pfDeduction + taxDeduction;
      const netSalary = grossSalary - totalDeductions;

      return {
        id: `pay-${emp.id}-${Date.now()}`,
        month,
        employeeId: emp.id,
        employeeCode: emp.employeeId,
        name: `${emp.firstName} ${emp.lastName}`,
        email: emp.email,
        department: emp.department?.name || 'General',
        designation: emp.designation?.title || 'Specialist',
        currencySymbol,
        baseSalary,
        basic,
        hra,
        specialAllowance,
        grossSalary,
        pfDeduction,
        taxDeduction,
        totalDeductions,
        netSalary,
        status: 'Processed',
        processedDate: new Date().toISOString().split('T')[0],
      };
    });

    return {
      month,
      processedCount: payslips.length,
      totalDisbursed: payslips.reduce((sum, p) => sum + p.netSalary, 0),
      currencySymbol,
      payslips,
    };
  }

  // ─── 8. Assets ────────────────────────────────────────────────────────────
  async getAssets(tenantId: string) {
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
    return this.prisma.asset.delete({ where: { id } });
  }

  // ─── 9. Documents ─────────────────────────────────────────────────────────
  async getDocuments(tenantId: string) {
    return this.prisma.document.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createDocument(tenantId: string, dto: any) {
    return this.prisma.document.create({
      data: {
        tenantId,
        title: dto.title,
        category: dto.category || 'Policy',
        fileUrl: dto.fileUrl || '/docs/sample.pdf',
        fileSize: dto.fileSize || '1.2 MB',
        employeeId: dto.employeeId || null,
      },
    });
  }

  async deleteDocument(tenantId: string, id: string) {
    return this.prisma.document.delete({ where: { id } });
  }

  // ─── 10. Recruitment ──────────────────────────────────────────────────────
  async getJobOpenings(tenantId: string) {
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
  async getPerformanceReviews(tenantId: string) {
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
  async getHelpdeskTickets(tenantId: string) {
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
    return this.prisma.helpdeskTicket.update({
      where: { id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
      },
    });
  }

  // ─── 13. Announcements ────────────────────────────────────────────────────
  async getAnnouncements(tenantId: string) {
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
  async getAuditLogs(tenantId: string) {
    return this.prisma.auditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  // ─── 15. Branding & Settings ──────────────────────────────────────────────
  async getTenantBranding(tenantId: string) {
    let branding = await this.prisma.tenantBranding.findUnique({ where: { tenantId } });
    if (!branding) {
      const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
      branding = await this.prisma.tenantBranding.create({
        data: { tenantId, companyName: tenant?.name || 'Company Portal' },
      });
    }
    return branding;
  }

  async updateTenantBranding(tenantId: string, dto: any) {
    return this.prisma.tenantBranding.upsert({
      where: { tenantId },
      update: dto,
      create: { tenantId, companyName: dto.companyName || 'Company Portal', ...dto },
    });
  }

  // ─── Attendance Management ────────────────────────────────────────────────
  async getAdminAttendances(tenantId: string, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return (this.prisma.attendance as any).findMany({
      where: { tenantId, date: targetDate },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            department: true,
            designation: true,
            shift: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAttendanceStats(tenantId: string, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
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
}
