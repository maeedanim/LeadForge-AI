
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  ResendEmailRequest,
  ResendEmailResponse,
} from '../interfaces/resend-email.interface';
import { ResendApiError } from './resend-api.error';

const RESEND_API_URL = 'https://api.resend.com/emails';
const REQUEST_TIMEOUT_MS = 10_000;

const RETRYABLE_STATUS_CODES = new Set([
  408,
  429,
  500,
  502,
  503,
  504,
]);

const MAX_RETRY_AFTER_MS = 30_000;

@Injectable()
export class ResendEmailClient {
  constructor(
    private readonly configService: ConfigService,
  ) {}

  async sendEmail(
    request: ResendEmailRequest,
  ): Promise<ResendEmailResponse> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>('EMAIL_FROM');

    if (!apiKey || !from) {
      throw new ResendApiError(
        'Resend email configuration is missing.',
        false,
      );
    }

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS,
    );

    try {
      const response = await fetch(RESEND_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': request.idempotencyKey,
        },
        body: JSON.stringify({
          from,
          to: [request.to],
          subject: request.subject,
          html: request.html,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const retryAfterMs = this.parseRetryAfter(
          response.headers.get('retry-after'),
        );

        throw new ResendApiError(
          `Resend rejected the email request (HTTP ${response.status}).`,
          RETRYABLE_STATUS_CODES.has(response.status),
          response.status,
          retryAfterMs,
        );
      }

      const body: unknown = await response.json();

      if (
        typeof body !== 'object' ||
        body === null ||
        !('id' in body) ||
        typeof body.id !== 'string' ||
        body.id.trim().length === 0
      ) {
        throw new ResendApiError(
          'Resend returned an invalid success response.',
          true,
          response.status,
        );
      }

      return { id: body.id };
    } catch (error: unknown) {
      if (error instanceof ResendApiError) {
        throw error;
      }

      if (
        error instanceof Error &&
        error.name === 'AbortError'
      ) {
        throw new ResendApiError(
          'Resend request timed out.',
          true,
        );
      }

      throw new ResendApiError(
        'Unable to communicate with Resend.',
        true,
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  private parseRetryAfter(
    value: string | null,
  ): number | null {
    if (!value) {
      return null;
    }

    const seconds = Number(value);

    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(
        seconds * 1000,
        MAX_RETRY_AFTER_MS,
      );
    }

    const retryDate = Date.parse(value);

    if (Number.isNaN(retryDate)) {
      return null;
    }

    return Math.min(
      Math.max(0, retryDate - Date.now()),
      MAX_RETRY_AFTER_MS,
    );
  }
}
