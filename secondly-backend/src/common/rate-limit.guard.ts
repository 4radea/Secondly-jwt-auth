import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';

export interface RateLimitOptions {
  limit: number;
  ttl: number;
}

const RATE_LIMIT_METADATA_KEY = 'secondly_rate_limit';
const DEFAULT_RATE_LIMIT: RateLimitOptions = {
  limit: 60,
  ttl: 60_000,
};

/**
 * Dekorator rate limit per endpoint (native ESM, kompatibel penuh dengan NestJS 12 di Vercel).
 */
export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_METADATA_KEY, options);

interface BucketEntry {
  count: number;
  resetAt: number;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, BucketEntry>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const options =
      this.reflector.getAllAndOverride<RateLimitOptions>(
        RATE_LIMIT_METADATA_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? DEFAULT_RATE_LIMIT;

    const now = Date.now();
    const ip = this.resolveClientIp(request);
    const routeKey = `${request.method}:${request.baseUrl || ''}${request.path || request.url}`;
    const bucketKey = `${ip}:${routeKey}`;

    const existing = this.buckets.get(bucketKey);
    let entry: BucketEntry;

    if (!existing || now >= existing.resetAt) {
      entry = { count: 1, resetAt: now + options.ttl };
      this.buckets.set(bucketKey, entry);
    } else {
      existing.count += 1;
      entry = existing;
    }

    const remaining = Math.max(0, options.limit - entry.count);
    const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    response.setHeader('X-RateLimit-Limit', String(options.limit));
    response.setHeader('X-RateLimit-Remaining', String(remaining));
    response.setHeader('X-RateLimit-Reset', String(resetSeconds));

    // Bersihkan bucket kedaluwarsa secara berkala agar memori tetap ringan
    if (this.buckets.size > 1000) {
      for (const [key, value] of this.buckets.entries()) {
        if (now >= value.resetAt) {
          this.buckets.delete(key);
        }
      }
    }

    if (entry.count > options.limit) {
      throw new HttpException(
        'Too Many Requests: batas percobaan terlampaui, silakan tunggu 1 menit.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private resolveClientIp(request: Request): string {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
    return request.ip || request.socket?.remoteAddress || 'unknown';
  }
}
