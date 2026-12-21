import { ConfigService } from '@nestjs/config';

import { Notification } from '../../../entities/notification.entity';
import { NotificationChannel } from '../enums/notification.enums';
import { HotLeadNotificationInput } from '../interfaces/hot-lead-notification.interface';
import { NotificationRepository } from '../repositories/notification.repository';
import { ResendApiError } from './resend-api.error';
import { NotificationsService } from './notifications.service';
import { ResendEmailClient } from './resend-email.client';

type SendEmailRequest = Parameters<ResendEmailClient['sendEmail']>[0];

describe('NotificationsService', () => {
  let service: NotificationsService;

  let claimForDeliveryMock: jest.MockedFunction<
    NotificationRepository['claimForDelivery']
  >;
  let incrementAttemptMock: jest.MockedFunction<
    NotificationRepository['incrementAttempt']
  >;
  let markSentMock: jest.MockedFunction<NotificationRepository['markSent']>;
  let markFailedMock: jest.MockedFunction<NotificationRepository['markFailed']>;
  let sendEmailMock: jest.MockedFunction<ResendEmailClient['sendEmail']>;

  let configGetMock: jest.Mock;

  const notification = {
    id: 'notification-uuid-123',
  } as Notification;

  const input: HotLeadNotificationInput = {
    leadId: 'lead-uuid-123',
    name: 'John Doe',
    email: 'john@example.com',
    company: 'Example Inc.',
    summary: 'Interested in enterprise services.',
    recommendedAction: 'Contact within 24 hours.',
  };

  function getSendRequest(index: number): SendEmailRequest {
    const call = sendEmailMock.mock.calls[index];

    if (!call) {
      throw new Error(`Email request at index ${index} was not found`);
    }

    return call[0];
  }

  beforeEach(() => {
    claimForDeliveryMock = jest
      .fn<
        ReturnType<NotificationRepository['claimForDelivery']>,
        Parameters<NotificationRepository['claimForDelivery']>
      >()
      .mockResolvedValue(notification);

    incrementAttemptMock = jest
      .fn<
        ReturnType<NotificationRepository['incrementAttempt']>,
        Parameters<NotificationRepository['incrementAttempt']>
      >()
      .mockResolvedValue(true);

    markSentMock = jest
      .fn<
        ReturnType<NotificationRepository['markSent']>,
        Parameters<NotificationRepository['markSent']>
      >()
      .mockResolvedValue(true);

    markFailedMock = jest
      .fn<
        ReturnType<NotificationRepository['markFailed']>,
        Parameters<NotificationRepository['markFailed']>
      >()
      .mockResolvedValue(true);

    sendEmailMock = jest
      .fn<
        ReturnType<ResendEmailClient['sendEmail']>,
        Parameters<ResendEmailClient['sendEmail']>
      >()
      .mockResolvedValue({
        id: 'resend-message-123',
      });

    configGetMock = jest.fn().mockReturnValue('sales@example.com');

    const notificationRepository = {
      claimForDelivery: claimForDeliveryMock,
      incrementAttempt: incrementAttemptMock,
      markSent: markSentMock,
      markFailed: markFailedMock,
    };

    const resendEmailClient = {
      sendEmail: sendEmailMock,
    };

    const configService = {
      get: configGetMock,
    };

    service = new NotificationsService(
      notificationRepository as unknown as NotificationRepository,
      resendEmailClient as unknown as ResendEmailClient,
      configService as unknown as ConfigService,
    );

    jest.spyOn(service['logger'], 'warn').mockImplementation();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('should skip notification when sales recipient is missing', async () => {
    configGetMock.mockReturnValue(undefined);

    await service.notifyHotLead(input);

    expect(claimForDeliveryMock).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it('should skip delivery when notification cannot be claimed', async () => {
    claimForDeliveryMock.mockResolvedValue(null);

    await service.notifyHotLead(input);

    expect(claimForDeliveryMock).toHaveBeenCalledWith(
      input.leadId,
      NotificationChannel.EMAIL,
      'sales@example.com',
    );

    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it('should send email and mark notification as SENT', async () => {
    await service.notifyHotLead(input);

    expect(sendEmailMock).toHaveBeenCalledTimes(1);

    const request = getSendRequest(0);

    expect(request).toEqual(
      expect.objectContaining({
        to: 'sales@example.com',
        subject: 'New HOT lead received',
        idempotencyKey: `hot-lead-email/${input.leadId}`,
      }),
    );

    expect(markSentMock).toHaveBeenCalledWith(
      notification.id,
      'resend-message-123',
    );

    expect(markFailedMock).not.toHaveBeenCalled();
  });

  it('should mark notification as FAILED for permanent provider errors', async () => {
    sendEmailMock.mockRejectedValue(
      new ResendApiError('Resend request failed.', false, 401),
    );

    await service.notifyHotLead(input);

    expect(sendEmailMock).toHaveBeenCalledTimes(1);

    expect(markFailedMock).toHaveBeenCalledWith(
      notification.id,
      'Resend request failed with HTTP 401.',
    );

    expect(markSentMock).not.toHaveBeenCalled();
    expect(incrementAttemptMock).not.toHaveBeenCalled();
  });

  it('should retry transient failures and succeed on a later attempt', async () => {
    jest.useFakeTimers();

    sendEmailMock
      .mockRejectedValueOnce(
        new ResendApiError('Temporary provider failure.', true, 503),
      )
      .mockResolvedValueOnce({
        id: 'resend-message-123',
      });

    const operation = service.notifyHotLead(input);

    await jest.runAllTimersAsync();
    await operation;

    expect(sendEmailMock).toHaveBeenCalledTimes(2);
    expect(incrementAttemptMock).toHaveBeenCalledTimes(1);

    expect(markSentMock).toHaveBeenCalledWith(
      notification.id,
      'resend-message-123',
    );

    expect(markFailedMock).not.toHaveBeenCalled();

    const firstRequest = getSendRequest(0);
    const secondRequest = getSendRequest(1);

    expect(secondRequest).toEqual(firstRequest);
  });

  it('should stop after three failed HTTP attempts', async () => {
    jest.useFakeTimers();

    sendEmailMock.mockRejectedValue(
      new ResendApiError('Temporary provider failure.', true, 503),
    );

    const operation = service.notifyHotLead(input);

    await jest.runAllTimersAsync();
    await operation;

    expect(sendEmailMock).toHaveBeenCalledTimes(3);
    expect(incrementAttemptMock).toHaveBeenCalledTimes(2);

    expect(markFailedMock).toHaveBeenCalledWith(
      notification.id,
      'Resend request failed with HTTP 503.',
    );

    expect(markSentMock).not.toHaveBeenCalled();
  });

  it('should escape HTML in lead and AI-generated content', async () => {
    const maliciousInput: HotLeadNotificationInput = {
      ...input,
      name: '<script>alert("xss")</script>',
      company: 'Example & Company',
      summary: '<img src=x onerror=alert(1)>',
      recommendedAction: 'Contact <strong>immediately</strong>',
    };

    await service.notifyHotLead(maliciousInput);

    const request = getSendRequest(0);

    expect(request.html).toContain(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;',
    );

    expect(request.html).toContain('Example &amp; Company');
    expect(request.html).toContain('&lt;img src=x onerror=alert(1)&gt;');

    expect(request.html).toContain(
      'Contact &lt;strong&gt;immediately&lt;/strong&gt;',
    );

    expect(request.html).not.toContain('<script>');
    expect(request.html).not.toContain('<img src=x');
  });

  it('should propagate database errors after provider acceptance without marking FAILED', async () => {
    markSentMock.mockRejectedValue(new Error('Database connection lost.'));

    await expect(service.notifyHotLead(input)).rejects.toThrow(
      'Database connection lost.',
    );

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(markFailedMock).not.toHaveBeenCalled();
  });
});
