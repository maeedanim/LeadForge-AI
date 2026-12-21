
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { resolve } from 'node:path';

import appConfig from './config/app.config';
import aiConfig from './config/ai.config';
import emailConfig from './config/email.config';
import { envValidationSchema } from './config/env.validation';
import { createDatabaseOptions } from './config/database.config';

import { AiModule } from './modules/ai/ai.module';
import { LeadsModule } from './modules/leads/leads.module';
import { AnalysisModule } from './modules/analysis/analysis.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolve(process.cwd(), '..', '.env'),
      validationSchema: envValidationSchema,
      load: [appConfig, aiConfig, emailConfig],
    }),

    TypeOrmModule.forRootAsync({
      useFactory: () => createDatabaseOptions(process.env),
    }),

    EventEmitterModule.forRoot(),

    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),

    AiModule,
    LeadsModule,
    AnalysisModule,
    NotificationsModule,
    HealthModule,
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}