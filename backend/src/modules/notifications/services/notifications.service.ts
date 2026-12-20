
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { NotificationChannel } from '../enums/notification.enums';
import { HotLeadNotificationInput } from '../interfaces/hot-lead-notification.interface';
import { NotificationRepository } from '../repositories/notification.repository';
import { ResendApiError } from './resend-api.error';
import { ResendEmailClient } from './resend-email.client';

const MAX_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 500;
const MAX_RETRY_DELAY_MS = 30_000;
const MAX_JITTER_MS = 250;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly resendEmailClient: ResendEmailClient,
    private readonly configService: ConfigService,
  ) {}

  async notifyHotLead(
    input: HotLeadNotificationInput,
  ): Promise<void> {
    const recipient = this.configService.get<string>(
      'email.salesNotifyEmail',
    );

    if (!recipient) {
      this.logger.warn(
        'HOT-lead notification skipped: sales recipient is not configured.',
      );
      return;
    }

    const notification =
      await this.notificationRepository.claimForDelivery(
        input.leadId,
        NotificationChannel.EMAIL,
        recipient,
      );

    if (!notification) {
      return;
    }

    const request = {
      to: recipient,
      subject: 'New HOT lead received',
      html: this.buildEmailHtml(input),
      idempotencyKey: `hot-lead-email/${input.leadId}`,
    };

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      if (attempt > 1) {
        const incremented =
          await this.notificationRepository.incrementAttempt(
            notification.id,
          );

        if (!incremented) {
          return;
        }
      }

      let result: { id: string };

      try {
        result = await this.resendEmailClient.sendEmail(request);
      } catch (error: unknown) {
        const retryable =
          error instanceof ResendApiError && error.retryable;

        const retryAfterMs =
          error instanceof ResendApiError
            ? error.retryAfterMs
            : null;

        if (retryable && attempt < MAX_ATTEMPTS) {
          await this.waitBeforeRetry(attempt, retryAfterMs);
          continue;
        }

        await this.notificationRepository.markFailed(
          notification.id,
          this.getSafeErrorMessage(error),
        );

        this.logger.warn(
          `HOT-lead email delivery failed for notification ${notification.id}.`,
        );

        return;
      }

      // Provider accepted the email. A database failure here must
      // propagate, leaving the notification PENDING for reconciliation.
      await this.notificationRepository.markSent(
        notification.id,
        result.id,
      );

      return;
    }
  }

  private async waitBeforeRetry(
    attempt: number,
    retryAfterMs: number | null,
  ): Promise<void> {
    const exponentialDelay = Math.min(
      BASE_RETRY_DELAY_MS * 2 ** (attempt - 1),
      MAX_RETRY_DELAY_MS,
    );

    const jitter = Math.floor(Math.random() * MAX_JITTER_MS);

    const delay = Math.min(
      Math.max(exponentialDelay + jitter, retryAfterMs ?? 0),
      MAX_RETRY_DELAY_MS,
    );

    await new Promise<void>((resolve) => {
      setTimeout(resolve, delay);
    });
  }

  private getSafeErrorMessage(error: unknown): string {
    if (error instanceof ResendApiError) {
      if (error.statusCode !== null) {
        return `Resend request failed with HTTP ${error.statusCode}.`;
      }

      return error.message.slice(0, 500);
    }

    return 'Unexpected email delivery failure.';
  }

  private buildEmailHtml(
    input: HotLeadNotificationInput,
  ): string {
    const company = input.company
      ? `<p><strong>Company:</strong> ${this.escapeHtml(input.company)}</p>`
      : '';

    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>New HOT Lead</title>
        </head>
        <body>
          <h2>New HOT Lead Received</h2>
          <p><strong>Name:</strong> ${this.escapeHtml(input.name)}</p>
          <p><strong>Email:</strong> ${this.escapeHtml(input.email)}</p>
          ${company}
          <h3>AI Summary</h3>
          <p>${this.escapeHtml(input.summary)}</p>
          <h3>Recommended Action</h3>
          <p>${this.escapeHtml(input.recommendedAction)}</p>
          <p><strong>Lead ID:</strong> ${this.escapeHtml(input.leadId)}</p>
        </body>
      </html>
    `;
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }
}
