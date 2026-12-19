import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserRepository } from '../../user/user.repository';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly config: ConfigService,
    private readonly userRepo: UserRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.secret', 'super-secret-access-key'),
    });
  }

  async validate(payload: any) {
    if (payload.tempMfa) {
      throw new UnauthorizedException('MFA verification required.');
    }
    const user = await this.userRepo.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is inactive or not found.');
    }
    return {
      id: user.id,
      email: user.email,
      tenantId: user.tenantId,
      isMfaEnabled: user.isMfaEnabled,
      isRootSeed: Boolean((user as any).isRootSeed),
      customPermissions: (user as any).customPermissions || null,
      impersonation: Boolean(payload.impersonation),
      impersonatedBy: payload.impersonatedBy || null,
    };
  }
}
