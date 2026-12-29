import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

type ExpressHandler = (req: Request, res: Response) => unknown;

let cachedHandlerPromise: Promise<ExpressHandler> | null = null;

/**
 * Adapter serverless (Vercel Functions) untuk NestJS.
 * Instance NestJS di-cache antar pemanggilan hangat (warm invocation)
 * agar tidak menginisialisasi ulang modul pada setiap request.
 */
export function getServerlessHandler(): Promise<ExpressHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = (async () => {
      const app = await NestFactory.create<NestExpressApplication>(AppModule);
      configureApp(app);
      await app.init();
      return app.getHttpAdapter().getInstance() as ExpressHandler;
    })();
  }
  return cachedHandlerPromise;
}
