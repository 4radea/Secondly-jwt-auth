import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

export function configureApp(app: NestExpressApplication): void {
  // Percayai reverse proxy platform hosting (Vercel/Render) agar IP klien asli terbaca oleh ThrottlerGuard
  app.set('trust proxy', 1);

  // Security headers HTTP (X-Content-Type-Options, X-Frame-Options, CSP, dll.)
  // crossOriginResourcePolicy: 'cross-origin' agar respons API tetap aman diakses lintas domain
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Batasi CORS hanya ke origin frontend yang diizinkan (dibaca dari env CORS_ORIGIN)
  // Hapus trailing slash agar tidak terjadi ketidakcocokan origin
  const allowedOrigins = (
    process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Mengaktifkan ValidationPipe secara global untuk validasi DTO & mencegah field liar
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
