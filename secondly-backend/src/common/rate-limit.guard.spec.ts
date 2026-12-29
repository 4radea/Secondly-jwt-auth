import { HttpException, HttpStatus, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitGuard } from './rate-limit.guard.js';

function createMockContext(ip = '127.0.0.1') {
  const headers: Record<string, string> = {};
  const request = {
    ip,
    method: 'POST',
    baseUrl: '',
    path: '/auth/login',
    url: '/auth/login',
    headers: {},
  };
  const response = {
    setHeader: vi.fn((k: string, v: string) => {
      headers[k] = v;
    }),
  };

  const context = {
    getHandler: () => () => undefined,
    getClass: () => class Dummy {},
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;

  return { context, headers };
}

describe('RateLimitGuard', () => {
  it('mengizinkan request dalam batas dan melempar HTTP 429 saat melebihi limit', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue({ limit: 2, ttl: 60_000 }),
    } as unknown as Reflector;

    const guard = new RateLimitGuard(reflector);
    const { context, headers } = createMockContext('10.0.0.1');

    expect(guard.canActivate(context)).toBe(true);
    expect(headers['X-RateLimit-Remaining']).toBe('1');

    expect(guard.canActivate(context)).toBe(true);
    expect(headers['X-RateLimit-Remaining']).toBe('0');

    try {
      guard.canActivate(context);
      expect.fail('Harusnya melempar HttpException 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  });
});
