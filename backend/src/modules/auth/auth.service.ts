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

  async validateUser(email: string, pass: string): Promise<any> {
    if (!email || !pass) return null;
    const user = await this.userRepo.findByEmail(email);
    if (user && user.passwordHash && (await this.encryptionService.verifyPassword(pass, user.passwordHash))) {
      const userRoles = await this.db.userRole.findMany({
        where: { userId: user.id },
        include: { role: true },
      });
      const roles = userRoles.map((ur) => ur.role.code);

      const { passwordHash, ...result } = user;
      return { ...result, roles };
    }
    return null;
  }

  async login(user: any) {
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

  async logout(userId: string, refreshToken: string) {
    const sessionId = this.encryptionService.sha256(refreshToken);
    await this.cacheService.del(CacheKeys.userSession(userId, sessionId));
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

    return {
      id: user.id,
      email: user.email,
      name: user.email.split('@')[0],
      role: roles[0] || 'Member',
      roles,
      permissions: Array.from(new Set(permissions)),
      tenantId: user.tenantId,
    };
  }
}
