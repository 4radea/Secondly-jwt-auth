import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard.js';

function createMockContext(authorization?: string) {
  const request: { headers: Record<string, string | undefined>; user?: unknown } =
    {
      headers: { authorization },
    };

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

describe('JwtAuthGuard', () => {
  const jwtService = {
    verifyAsync: vi.fn(),
  } as unknown as JwtService;

  let guard: JwtAuthGuard;

  beforeEach(() => {
    vi.clearAllMocks();
    guard = new JwtAuthGuard(jwtService);
  });

  it('menolak request tanpa header Authorization (401)', async () => {
    const { context } = createMockContext(undefined);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('menolak request dengan token tidak valid (401)', async () => {
    vi.spyOn(jwtService, 'verifyAsync').mockRejectedValue(
      new Error('invalid token'),
    );
    const { context } = createMockContext('Bearer token-palsu');

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('mengizinkan request dengan Bearer token valid dan mengisi request.user', async () => {
    const payload = { sub: 1, email: 'demo@secondly.id', nama: 'Aradea Demo' };
    vi.spyOn(jwtService, 'verifyAsync').mockResolvedValue(payload);
    const { context, request } = createMockContext('Bearer token-valid');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(payload);
  });
});
