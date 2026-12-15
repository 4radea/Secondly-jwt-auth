import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export interface JwtPayload {
  sub: number;
  email: string;
  nama: string;
}

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

/**
 * Guard untuk memproteksi endpoint privat.
 * Memverifikasi token JWT dari header `Authorization: Bearer <token>`.
 * Request tanpa token atau dengan token tidak valid/kedaluwarsa ditolak (401).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException(
        'Token tidak ditemukan. Silakan login terlebih dahulu.',
      );
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      (request as AuthenticatedRequest).user = payload;
    } catch {
      throw new UnauthorizedException(
        'Token tidak valid atau sudah kedaluwarsa.',
      );
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader) return undefined;

    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' && token ? token : undefined;
  }
}
