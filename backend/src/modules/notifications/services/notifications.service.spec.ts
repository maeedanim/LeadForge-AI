import { ConfigService } from '@nestjs/config';

import { Notification } from '../../../entities/notification.entity';
import { NotificationRepository } from '../repositories/notification.repository';
import { ResendApiError } from './resend-api.error';
import { ResendEmailClient } from './resend-email.client';
import { NotificationsService } from './notifications.service';
import { NotificationChannel } from '../enums/notification.enums';
import { HotLeadNotificationInput } from '../interfaces/hot-lead-notification.interface';

describe('NotificationsService', () => {
  let service: NotificationsService;

  let notificationRepository: {
    claimForDelivery: jest.Mock;
    incrementAttempt: jest.Mock;
    markSent: jest.Mock;
    markFailed: jest.Mock;
  };

  let resendEmailClient: {
    sendEmail: jest.Mock;
  };

  let configService: {
    get: jest.Mock;
  };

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

  beforeEach(() => {
    notificationRepository = {
      claimForDelivery: jest.fn().mockResolvedValue(notification),
      incrementAttempt: jest.fn().mockResolvedValue(true),
      markSent: jest.fn().mockResolvedValue(true),
      markFailed: jest.fn().mockResolvedValue(true),
    };

    resendEmailClient = {
      sendEmail: jest.fn().mockResolvedValue({
        id: 'resend-message-123',
      }),
    };

    configService = {
      get: jest.fn().mockReturnValue('sales@example.com'),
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
    configService.get.mockReturnValue(undefined);

    await service.notifyHotLead(input);

    expect(notificationRepository.claimForDelivery).not.toHaveBeenCalled();
    expect(resendEmailClient.sendEmail).not.toHaveBeenCalled();
  });

  it('should skip delivery when notification cannot be claimed', async () => {
    notificationRepository.claimForDelivery.mockResolvedValue(null);

    await service.notifyHotLead(input);

    expect(notificationRepository.claimForDelivery).toHaveBeenCalledWith(
      input.leadId,
      NotificationChannel.EMAIL,
      'sales@example.com',
    );

    expect(resendEmailClient.sendEmail).not.toHaveBeenCalled();
  });

  it('should send email and mark notification as SENT', async () => {
    await service.notifyHotLead(input);

    expect(resendEmailClient.sendEmail).toHaveBeenCalledTimes(1);

    const request = resendEmailClient.sendEmail.mock.calls[0][0];

    expect(request).toEqual(
      expect.objectContaining({
        to: 'sales@example.com',
        subject: 'New HOT lead received',
        idempotencyKey: `hot-lead-email/${input.leadId}`,
      }),
    );

    expect(notificationRepository.markSent).toHaveBeenCalledWith(
      notification.id,
      'resend-message-123',
    );

    expect(notificationRepository.markFailed).not.toHaveBeenCalled();
  });

  it('should mark notification as FAILED for permanent provider errors', async () => {
    resendEmailClient.sendEmail.mockRejectedValue(
      new ResendApiError('Resend request failed.', false, 401),
    );

    await service.notifyHotLead(input);

    expect(resendEmailClient.sendEmail).toHaveBeenCalledTimes(1);

    expect(notificationRepository.markFailed).toHaveBeenCalledWith(
      notification.id,
      'Resend request failed with HTTP 401.',
    );

    expect(notificationRepository.markSent).not.toHaveBeenCalled();
    expect(notificationRepository.incrementAttempt).not.toHaveBeenCalled();
  });

  it('should retry transient failures and succeed on a later attempt', async () => {
    jest.useFakeTimers();

    resendEmailClient.sendEmail
      .mockRejectedValueOnce(
        new ResendApiError('Temporary provider failure.', true, 503),
      )
      .mockResolvedValueOnce({
        id: 'resend-message-123',
      });

    const operation = service.notifyHotLead(input);

    await jest.runAllTimersAsync();
    await operation;

    expect(resendEmailClient.sendEmail).toHaveBeenCalledTimes(2);
    expect(notificationRepository.incrementAttempt).toHaveBeenCalledTimes(1);

    expect(notificationRepository.markSent).toHaveBeenCalledWith(
      notification.id,
      'resend-message-123',
    );

    expect(notificationRepository.markFailed).not.toHaveBeenCalled();

    const firstRequest = resendEmailClient.sendEmail.mock.calls[0][0];
    const secondRequest = resendEmailClient.sendEmail.mock.calls[1][0];

    expect(secondRequest).toEqual(firstRequest);
  });

  it('should stop after three failed HTTP attempts', async () => {
    jest.useFakeTimers();

    resendEmailClient.sendEmail.mockRejectedValue(
      new ResendApiError('Temporary provider failure.', true, 503),
    );

    const operation = service.notifyHotLead(input);

    await jest.runAllTimersAsync();
    await operation;

    expect(resendEmailClient.sendEmail).toHaveBeenCalledTimes(3);
    expect(notificationRepository.incrementAttempt).toHaveBeenCalledTimes(2);

    expect(notificationRepository.markFailed).toHaveBeenCalledWith(
      notification.id,
      'Resend request failed with HTTP 503.',
    );

    expect(notificationRepository.markSent).not.toHaveBeenCalled();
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

    const request = resendEmailClient.sendEmail.mock.calls[0][0];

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
    notificationRepository.markSent.mockRejectedValue(
      new Error('Database connection lost.'),
    );

    await expect(service.notifyHotLead(input)).rejects.toThrow(
      'Database connection lost.',
    );

    expect(resendEmailClient.sendEmail).toHaveBeenCalledTimes(1);

    expect(notificationRepository.markFailed).not.toHaveBeenCalled();
  });
});
