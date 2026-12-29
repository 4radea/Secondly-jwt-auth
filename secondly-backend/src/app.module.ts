import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProdukModule } from './produk/produk.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiModule } from './ai/ai.module.js';
import { RateLimitGuard } from './common/rate-limit.guard.js';

@Module({
  imports: [
    // Memuat variabel dari file .env (DATABASE_URL, JWT_SECRET, CORS_ORIGIN, GEMINI_API_KEY)
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProdukModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Rate limiting global native ESM: maks 60 req/menit per IP;
    // endpoint sensitif (/auth/login, /auth/register, /ai/draft-produk) menggunakan @RateLimit lebih ketat
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule {}
