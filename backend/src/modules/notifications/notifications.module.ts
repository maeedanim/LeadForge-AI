
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Notification } from '../../entities/notification.entity';
import { NotificationRepository } from './repositories/notification.repository';
import { NotificationsService } from './services/notifications.service';
import { ResendEmailClient } from './services/resend-email.client';

@Module({
  imports: [TypeOrmModule.forFeature([Notification])],
  providers: [
    NotificationRepository,
    ResendEmailClient,
    NotificationsService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
