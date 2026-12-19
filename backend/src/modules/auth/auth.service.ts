import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UserRepository } from '../user/user.repository';
import { EncryptionService } from '../../infrastructure/encryption/encryption.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { CacheKeys } from '../../infrastructure/cache/keys/cache-keys';
import { DatabaseService } from '../../database/database.service';
import { authenticator } from 'otplib';
import * as qrcode from 'qrcode';

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly jwtService: JwtService,
    private readonly encryptionService: EncryptionService,
    private readonly cacheService: CacheService,
    private readonly config: ConfigService,
    private readonly db: DatabaseService,
  ) {}

  async validateUser(emailInput: string, pass: string): Promise<any> {
    if (!emailInput || !pass) return null;
    const cleanEmail = emailInput.trim().toLowerCase();

    let user = await this.userRepo.findByEmail(cleanEmail);

    // Auto-provision User account if Employee record exists without a User login
    if (!user) {
      const emp = await this.db.employee.findFirst({
        where: {
          email: { equals: cleanEmail, mode: 'insensitive' },
        },
      });

      if (emp) {
        const defaultPassword = 'User@123';
        const passwordHash = await this.encryptionService.hashPassword(defaultPassword);
        user = await this.db.user.create({
          data: {
            tenantId: emp.tenantId,
            email: emp.email.toLowerCase(),
            passwordHash,
            isActive: emp.status === 'Active',
          },
        });

        // Link Employee to User
        await this.db.employee.update({
          where: { id: emp.id },
          data: { userId: user.id },
        });

        // Find or assign Employee role
        let empRole = await this.db.role.findFirst({
          where: { tenantId: emp.tenantId, code: 'employee' },
        });
        if (!empRole) {
          empRole = await this.db.role.findFirst({
            where: { code: 'employee' },
          });
        }
        if (empRole) {
          await this.db.userRole.create({
            data: { userId: user.id, roleId: empRole.id },
          });
        }
      }
    }

    if (user) {
      if (user.isActive === false) {
        throw new UnauthorizedException('Account has been deactivated. Access denied.');
      }

      if (user.passwordHash) {
        const isMatch = await this.encryptionService.verifyPassword(pass, user.passwordHash);

        if (isMatch) {
          const userRoles = await this.db.userRole.findMany({
            where: { userId: user.id },
            include: { role: true },
          });
          const roles = userRoles.map((ur) => ur.role.code);

          const { passwordHash, mfaSecret, ...result } = user;
          return { ...result, roles };
        }
      }
    }
    return null;
  }

  async login(user: any) {
    if (Array.isArray(user.roles) && user.roles.includes('super_admin')) {
      this.db.auditLog
        .create({
          data: {
            tenantId: null,
            userId: user.id,
            action: 'SUPER_ADMIN_LOGIN',
            resource: 'Auth',
            resourceId: user.id,
            newValues: { email: user.email, isRootSeed: Boolean(user.isRootSeed) },
            correlationId: `login-${Date.now()}`,
          },
        })
        .catch(() => {});
    }

    if (user.isMfaEnabled) {
      const mfaToken = this.jwtService.sign(
        { sub: user.id, email: user.email, tempMfa: true },
        {
          secret: this.config.get<string>('jwt.secret'),
          expiresIn: '5m',
        },
      );
      return { requireMfa: true, mfaToken };
    }

    return this.generateTokens(user);
  }

  async generateTokens(user: any) {
    const payload = { email: user.email, sub: user.id, tenantId: user.tenantId };
    
    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('jwt.secret'),
      expiresIn: this.config.get<string>('jwt.expiresIn') as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('jwt.refreshSecret'),
      expiresIn: this.config.get<string>('jwt.refreshExpiresIn') as any,
    });

    const sessionId = this.encryptionService.sha256(refreshToken);
    await this.cacheService.set(CacheKeys.userSession(user.id, sessionId), { active: true }, 604800); // 7 days

    return {
      accessToken,
      refreshToken,
    };
  }

  async refresh(user: any, refreshToken: string) {
    const sessionId = this.encryptionService.sha256(refreshToken);
    const sessionKey = CacheKeys.userSession(user.id, sessionId);
    const activeSession = await this.cacheService.get(sessionKey);
    if (!activeSession) {
      throw new UnauthorizedException('Invalid or expired refresh token session.');
    }

    await this.cacheService.del(sessionKey);
    return this.generateTokens(user);
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      const sessionId = this.encryptionService.sha256(refreshToken);
      await this.cacheService.del(CacheKeys.userSession(userId, sessionId));
    }
  }

  async verifyMfaTokenAndLogin(bearerToken: string, code: string) {
    if (!bearerToken) {
      throw new UnauthorizedException('MFA token is required.');
    }
    let payload: any;
    try {
      payload = this.jwtService.verify(bearerToken, {
        secret: this.config.get<string>('jwt.secret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired MFA token.');
    }
    const user = await this.userRepo.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is inactive or not found.');
    }
    const isValid = await this.verifyMfaCode(user.id, code);
    if (!isValid) {
      throw new UnauthorizedException('Invalid MFA token code.');
    }
    return this.generateTokens(user);
  }

  async generateMfaSecret(userId: string, email: string) {
    const secret = authenticator.generateSecret();
    const otpauthUrl = authenticator.keyuri(email, 'Multi-Tenant SaaS', secret);
    
    const encryptedSecret = this.encryptionService.encrypt(secret);
    
    await this.userRepo.update(userId, {
      mfaSecret: JSON.stringify(encryptedSecret),
    });

    const qrCodeUrl = await qrcode.toDataURL(otpauthUrl);
    return { secret, qrCodeUrl };
  }

  async verifyMfaCode(userId: string, code: string): Promise<boolean> {
    const user = await this.userRepo.findById(userId);
    if (!user || !user.mfaSecret) return false;

    const encryptedSecret = JSON.parse(user.mfaSecret);
    const secret = this.encryptionService.decrypt(
      encryptedSecret.cipherText,
      encryptedSecret.iv,
      encryptedSecret.tag,
    );

    const isValid = authenticator.verify({ token: code, secret });
    if (isValid && !user.isMfaEnabled) {
      await this.userRepo.update(userId, { isMfaEnabled: true });
    }
    return isValid;
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new Error('User not found');

    const rolesData = await this.db.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    const roles = rolesData.map((ur) => ur.role.code);

    const permissions: string[] = [];
    for (const roleData of rolesData) {
      const rpData = await this.db.rolePermission.findMany({
        where: { roleId: roleData.roleId },
        include: { permission: true },
      });
      permissions.push(...rpData.map((rp) => rp.permission.code));
    }

    // Also include Department-level permissions assigned to the Employee
    try {
      const employee = await this.db.employee.findFirst({
        where: { userId },
        include: { department: true },
      });
      if (employee?.department?.permissions && Array.isArray(employee.department.permissions)) {
        permissions.push(...(employee.department.permissions as string[]));
      }
    } catch {
      // Ignore if employee record or department doesn't exist
    }

    const hasCustomPerms = Array.isArray((user as any).customPermissions);
    const isRestrictedSuperAdmin = roles.includes('super_admin') && !(user as any).isRootSeed && hasCustomPerms;
    const effectivePerms = isRestrictedSuperAdmin
      ? ((user as any).customPermissions as string[])
      : hasCustomPerms
        ? [...permissions, ...((user as any).customPermissions as string[])]
        : permissions;

    return {
      id: user.id,
      email: user.email,
      name: user.email.split('@')[0],
      role: roles[0] || 'Member',
      roles,
      isRootSeed: Boolean((user as any).isRootSeed),
      permissions: Array.from(new Set(effectivePerms)),
      tenantId: user.tenantId,
    };
  }
}
