
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Lead } from './lead.entity';
import {
  NotificationChannel,
  NotificationStatus,
} from '../modules/notifications/enums/notification.enums';

@Entity('notifications')
@Index('UQ_notifications_lead_channel', ['leadId', 'channel'], {
  unique: true,
})
@Index('IDX_notifications_status', ['status'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  leadId!: string;

  @ManyToOne(() => Lead, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'leadId' })
  lead!: Lead;

  @Column({
    type: 'enum',
    enum: NotificationChannel,
    enumName: 'notifications_channel_enum',
  })
  channel!: NotificationChannel;

  @Column({ type: 'varchar', length: 320 })
  recipient!: string;

  @Column({
    type: 'enum',
    enum: NotificationStatus,
    enumName: 'notifications_status_enum',
    default: NotificationStatus.PENDING,
  })
  status!: NotificationStatus;

  @Column({ type: 'integer', default: 0 })
  attempts!: number;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  providerMessageId!: string | null;

  @Column({
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  error!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
