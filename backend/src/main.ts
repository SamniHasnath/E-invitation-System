import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { APP_CONFIG, AppConfig } from './config/configuration';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.port);
  Logger.log(`InviteAura API listening on http://localhost:${config.port}/api (${config.nodeEnv})`, 'Bootstrap');
  if (config.mail.transport === 'console') {
    Logger.warn('MAIL_TRANSPORT=console — emails are NOT sent; links are printed to this log.', 'Bootstrap');
  }
}
bootstrap();
