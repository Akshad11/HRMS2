import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController (All Endpoints & Edge Cases)', () => {
  let controller: AuthController;
  let authService: any;

  beforeEach(async () => {
    authService = {
      validateUser: jest.fn(),
      login: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
      getProfile: jest.fn(),
      generateMfaSecret: jest.fn(),
      verifyMfaTokenAndLogin: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('POST /auth/login - succeeds with valid tenant user credentials', async () => {
    const payload = { email: 'hr@acme.com', password: 'Password123!' };
    const validatedUser = { id: 'u1', email: 'hr@acme.com' };
    const expected = { accessToken: 'jwt-access', refreshToken: 'jwt-refresh', user: validatedUser };
    authService.validateUser.mockResolvedValue(validatedUser);
    authService.login.mockResolvedValue(expected);

    const res = await controller.login(payload as any);
    expect(authService.validateUser).toHaveBeenCalledWith('hr@acme.com', 'Password123!');
    expect(authService.login).toHaveBeenCalledWith(validatedUser);
    expect(res.accessToken).toBe('jwt-access');
  });

  it('POST /auth/login - throws UnauthorizedException when validateUser returns null', async () => {
    authService.validateUser.mockResolvedValue(null);
    await expect(controller.login({ email: 'bad@acme.com', password: 'wrong' } as any)).rejects.toThrow(UnauthorizedException);
  });

  it('POST /auth/login - rejects Super Admin on company portal login when forbidden', async () => {
    authService.validateUser.mockResolvedValue({ id: 'root', roles: ['super_admin'] });
    authService.login.mockRejectedValue(new ForbiddenException('Use super-login console'));
    await expect(controller.login({ email: 'root@rostryx.in', password: 'secret' } as any)).rejects.toThrow(ForbiddenException);
  });

  it('POST /auth/refresh - forwards user and refreshToken', async () => {
    authService.refresh.mockResolvedValue({ accessToken: 'new-jwt' });
    const req = { headers: { authorization: 'Bearer refresh-tok-123' } };
    const user = { id: 'u1', refreshToken: 'refresh-tok-123' };
    const res = await controller.refresh(req, user);
    expect(authService.refresh).toHaveBeenCalledWith(user, 'refresh-tok-123');
    expect(res.accessToken).toBe('new-jwt');
  });

  it('POST /auth/refresh - propagates UnauthorizedException on invalid refresh token', async () => {
    authService.refresh.mockRejectedValue(new UnauthorizedException('Invalid refresh token'));
    await expect(controller.refresh({ headers: {} }, { id: 'u1' })).rejects.toThrow(UnauthorizedException);
  });

  it('POST /auth/logout - revokes refresh token and returns void (204)', async () => {
    authService.logout.mockResolvedValue(undefined);
    const req = { headers: { authorization: 'Bearer access-tok' } };
    const res = await controller.logout(req, { id: 'u1' }, { refreshToken: 'ref-tok' } as any);
    expect(authService.logout).toHaveBeenCalledWith('u1', 'ref-tok');
    expect(res).toBeUndefined();
  });

  it('GET /auth/me - returns authenticated user profile & permissions', async () => {
    authService.getProfile.mockResolvedValue({ id: 'u1', permissions: ['hr.manage'], isRootSeed: false });
    const res = await controller.getProfile({ id: 'u1' });
    expect(res.permissions).toContain('hr.manage');
  });

  it('POST /auth/mfa/setup - returns QR secret', async () => {
    authService.generateMfaSecret.mockResolvedValue({ secret: 'BASE32SECRET', qrCode: 'data:image/png;base64,...' });
    const res = await controller.setupMfa({ id: 'u1', email: 'hr@acme.com' });
    expect(authService.generateMfaSecret).toHaveBeenCalledWith('u1', 'hr@acme.com');
    expect(res.secret).toBe('BASE32SECRET');
  });

  it('POST /auth/mfa/verify - verifies 6-digit TOTP code and rejects invalid code', async () => {
    authService.verifyMfaTokenAndLogin.mockResolvedValue({ mfaEnabled: true });
    const req = { headers: { authorization: 'Bearer mfa-temp-tok' } };
    const res = await controller.verifyMfa(req, { code: '123456' } as any);
    expect(authService.verifyMfaTokenAndLogin).toHaveBeenCalledWith('mfa-temp-tok', '123456');
    expect(res.mfaEnabled).toBe(true);

    authService.verifyMfaTokenAndLogin.mockRejectedValue(new BadRequestException('Invalid TOTP code'));
    await expect(controller.verifyMfa(req, { code: '000000' } as any)).rejects.toThrow(BadRequestException);
  });
});
