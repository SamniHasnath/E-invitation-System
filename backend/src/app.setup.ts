import { BadRequestException, INestApplication, ValidationError, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { resolve } from 'path';
import express from 'express';
import { APP_CONFIG, AppConfig } from './config/configuration';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ErrorCode } from './common/errors';

const flatten = (errors: ValidationError[], parent = ''): Record<string, string[]> =>
  errors.reduce<Record<string, string[]>>((acc, e) => {
    const key = parent ? `${parent}.${e.property}` : e.property;
    if (e.constraints) acc[key] = Object.values(e.constraints);
    if (e.children?.length) Object.assign(acc, flatten(e.children, key));
    return acc;
  }, {});

/** Shared by main.ts and the e2e tests so tests exercise the real pipeline. */
export function configureApp(app: INestApplication) {
  const config = app.get<AppConfig>(APP_CONFIG);
  const express_ = app as NestExpressApplication;

  if (process.env.TRUST_PROXY) express_.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
  express_.disable('x-powered-by');

  app.use(helmet());
  // Uploaded images (random filenames, written by UploadsService). Read-only, no directory listing.
  express_.use(
    '/uploads',
    express.static(resolve(process.cwd(), config.uploads.dir), {
      index: false,
      dotfiles: 'deny',
      fallthrough: true,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        // Cover photos are shown on public invitation pages, possibly from another origin.
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    }),
  );
  app.use(cookieParser());
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true, // e.g. a `role` field in /register is rejected outright
      transform: true,
      exceptionFactory: (errors) =>
        new BadRequestException({
          code: ErrorCode.VALIDATION_FAILED,
          message: 'Please check the highlighted fields.',
          errors: flatten(errors),
        }),
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  return app;
}
