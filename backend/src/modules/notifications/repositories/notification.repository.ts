import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { Notification } from '../../../entities/notification.entity';
import {
  NotificationChannel,
  NotificationStatus,
} from '../enums/notification.enums';

const MAX_ATTEMPTS = 3;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getReturnedId(raw: unknown): string | undefined {
  if (!Array.isArray(raw)) {
    return undefined;
  }

  const first: unknown = raw[0];

  if (!isRecord(first)) {
    return undefined;
  }

  const id = first['id'];

  return typeof id === 'string' ? id : undefined;
}

@Injectable()
export class NotificationRepository {
  constructor(
    @InjectRepository(Notification)
    private readonly repository: Repository<Notification>,
  ) {}

  private getRepository(manager?: EntityManager): Repository<Notification> {
    return manager ? manager.getRepository(Notification) : this.repository;
  }

  async findByLeadAndChannel(
    leadId: string,
    channel: NotificationChannel,
    manager?: EntityManager,
  ): Promise<Notification | null> {
    return this.getRepository(manager).findOne({
      where: { leadId, channel },
    });
  }

  /**
   * Atomically creates a notification or reclaims an eligible
   * FAILED/stale PENDING notification.
   *
   * Returns null when another worker owns the claim, the notification
   * was already sent, or retry limits have been reached.
   */
  async claimForDelivery(
    leadId: string,
    channel: NotificationChannel,
    recipient: string,
    manager?: EntityManager,
  ): Promise<Notification | null> {
    const repository = this.getRepository(manager);

    // First attempt: insert and claim atomically.
    const insertResult = await repository
      .createQueryBuilder()
      .insert()
      .into(Notification)
      .values({
        leadId,
        channel,
        recipient,
        status: NotificationStatus.PENDING,
        attempts: 1,
        providerMessageId: null,
        error: null,
      })
      .orIgnore()
      .returning(['id'])
      .execute();

    const insertedId = getReturnedId(insertResult.raw);

    if (insertedId) {
      return repository.findOne({
        where: { id: insertedId },
      });
    }

    // Existing record: only retry eligible FAILED or stale PENDING rows.
    const updateResult = await repository
      .createQueryBuilder()
      .update(Notification)
      .set({
        status: NotificationStatus.PENDING,
        attempts: () => '"attempts" + 1',
        error: null,
        updatedAt: () => 'NOW()',
      })
      .where('"leadId" = :leadId', { leadId })
      .andWhere('"channel" = :channel', { channel })
      .andWhere('"attempts" < :maxAttempts', {
        maxAttempts: MAX_ATTEMPTS,
      })
      .andWhere('"createdAt" > NOW() - INTERVAL \'23 hours\'')
      .andWhere(
        `(
          "status" = :failed
          OR (
            "status" = :pending
            AND "updatedAt" < NOW() - INTERVAL '5 minutes'
          )
        )`,
        {
          failed: NotificationStatus.FAILED,
          pending: NotificationStatus.PENDING,
        },
      )
      .returning(['id'])
      .execute();

    const reclaimedId = getReturnedId(updateResult.raw);

    if (!reclaimedId) {
      return null;
    }

    return repository.findOne({
      where: { id: reclaimedId },
    });
  }

  async markSent(
    id: string,
    providerMessageId: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.getRepository(manager)
      .createQueryBuilder()
      .update(Notification)
      .set({
        status: NotificationStatus.SENT,
        providerMessageId,
        error: null,
        updatedAt: () => 'NOW()',
      })
      .where('"id" = :id', { id })
      .andWhere('"status" = :pending', {
        pending: NotificationStatus.PENDING,
      })
      .execute();

    return (result.affected ?? 0) > 0;
  }

  async markFailed(
    id: string,
    error: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.getRepository(manager)
      .createQueryBuilder()
      .update(Notification)
      .set({
        status: NotificationStatus.FAILED,
        error: error.slice(0, 500),
        updatedAt: () => 'NOW()',
      })
      .where('"id" = :id', { id })
      .andWhere('"status" = :pending', {
        pending: NotificationStatus.PENDING,
      })
      .execute();

    return (result.affected ?? 0) > 0;
  }

  async incrementAttempt(id: string): Promise<boolean> {
    const result = await this.getRepository()
      .createQueryBuilder()
      .update(Notification)
      .set({
        attempts: () => '"attempts" + 1',
        updatedAt: () => 'NOW()',
      })
      .where('id = :id', { id })
      .andWhere('"status" = :status', {
        status: NotificationStatus.PENDING,
      })
      .andWhere('"attempts" < :maxAttempts', {
        maxAttempts: 3,
      })
      .execute();

    return (result.affected ?? 0) > 0;
  }
}
