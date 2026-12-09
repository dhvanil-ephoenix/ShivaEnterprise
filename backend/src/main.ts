import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import type { Request, Response, NextFunction } from 'express';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());
  if (process.env.FRONTEND_REVALIDATE_URL && process.env.CATALOG_REVALIDATE_SECRET) {
    app.use('/graphql', (_req: Request, res: Response, next: NextFunction) => {
      res.setHeader('x-catalog-refresh-owner', 'backend');
      next();
    });
  }
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  const allowedOrigins = [
    process.env.ADMIN_ORIGIN,
    process.env.NODE_ENV !== 'production' ? process.env.ADMIN_DEV_ORIGINS : undefined,
  ].flatMap(origins => (origins ?? '').split(',')).map(origin => origin.trim()).filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });
  const host = process.env.HOST?.trim();
  const port = process.env.PORT?.trim();
  if (!port || !/^\d+$/.test(port) || Number(port) > 65535) {
    throw new Error('Configure PORT with a valid backend port');
  }
  if (host) await app.listen(Number(port), host);
  else await app.listen(Number(port));
}
await bootstrap();
