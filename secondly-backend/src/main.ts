import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Percayai reverse proxy platform hosting (Render/Railway) agar IP klien asli terbaca oleh ThrottlerGuard
  app.set('trust proxy', 1);

  // Security headers HTTP (X-Content-Type-Options, X-Frame-Options, CSP, dll.)
  // crossOriginResourcePolicy: 'cross-origin' agar respons API tetap aman diakses lintas domain (Vercel -> Render)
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

  // Bind ke 0.0.0.0 dengan port dinamis dari platform hosting (process.env.PORT)
  const port = process.env.PORT ? Number(process.env.PORT) : 3000;
  await app.listen(port, '0.0.0.0');
}
void bootstrap();
