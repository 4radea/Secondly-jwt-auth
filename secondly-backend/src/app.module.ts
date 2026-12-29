import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProdukModule } from './produk/produk.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiModule } from './ai/ai.module.js';

@Module({
  imports: [
    // Memuat variabel dari file .env (DATABASE_URL, JWT_SECRET, CORS_ORIGIN, GEMINI_API_KEY)
    ConfigModule.forRoot({ isGlobal: true }),
    // Rate limiting global: maks 60 request / menit per IP
    // Endpoint sensitif (/auth/login & /auth/register) dibatasi lebih ketat (5 / menit)
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 60,
      },
    ]),
    PrismaModule,
    AuthModule,
    ProdukModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
