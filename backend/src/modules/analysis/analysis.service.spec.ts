import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';

import { AiService } from '../ai/ai.service';
import { AiLeadCategory } from '../ai/enums/ai-lead-category.enum';
import type { AiAnalysisResult } from '../ai/interfaces/ai-analysis-result.interface';
import { Lead } from '../../entities/lead.entity';
import {
  LeadAnalysisStatus,
  LeadCategory,
  LeadStatus,
} from '../leads/enums/lead.enums';
import { LeadsService } from '../leads/leads.service';
import { NotificationsService } from '../notifications/services/notifications.service';

import { AnalysisService } from './analysis.service';
import { LeadAnalysis } from '../../entities/lead-analysis.entity';
import { AnalysisStatus } from './enums/analysis-status.enum';
import { LeadAnalysisRepository } from './repositories/lead-analysis.repository';

describe('AnalysisService', () => {
  let service: AnalysisService;

  let dataSource: DataSource;
  let leadsService: LeadsService;
  let aiService: AiService;
  let analysisRepository: LeadAnalysisRepository;
  let configService: ConfigService;
  let notificationsService: NotificationsService;

  let transaction: jest.Mock;

  const manager = {} as EntityManager;

  const findByIdMock = jest.fn();
  const completeAnalysisMock = jest.fn();
  const failAnalysisMock = jest.fn();
  const aiAnalyzeMock = jest.fn();
  const createAnalysisMock = jest.fn();
  const findByLeadIdMock = jest.fn();
  const configGetMock = jest.fn();
  const notifyHotLeadMock = jest.fn();

  const lead = {
    id: 'lead-uuid-123',
    name: 'John Doe',
    email: 'john@example.com',
    phone: null,
    company: 'Acme Technologies',
    message: 'We need an enterprise CRM solution urgently.',
    status: LeadStatus.NEW,
    analysisStatus: LeadAnalysisStatus.PENDING,
    analysisStartedAt: new Date(),
    category: LeadCategory.WARM,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Lead;

  const aiResult: AiAnalysisResult = {
    category: AiLeadCategory.HOT,
    summary: 'Interested in an enterprise CRM solution.',
    recommendedAction: 'Schedule a sales call.',
    reasoning: 'The lead has an urgent business requirement.',
  };

  const completedAnalysis = {
    id: 'analysis-uuid-123',
    leadId: lead.id,
    category: LeadCategory.HOT,
    summary: aiResult.summary,
    recommendedAction: aiResult.recommendedAction,
    reasoning: aiResult.reasoning,
    provider: 'gemini',
    model: 'gemini-test-model',
    status: AnalysisStatus.COMPLETED,
    error: null,
    createdAt: new Date(),
  } as LeadAnalysis;

  beforeEach(() => {
    jest.clearAllMocks();

    transaction = jest.fn(
      async (callback: (manager: EntityManager) => Promise<unknown>) =>
        callback(manager),
    );

    dataSource = {
      transaction,
    } as unknown as DataSource;

    findByIdMock.mockResolvedValue(lead);
    completeAnalysisMock.mockResolvedValue({
      ...lead,
      category: LeadCategory.HOT,
      analysisStatus: LeadAnalysisStatus.COMPLETED,
      analysisStartedAt: null,
    });
    failAnalysisMock.mockResolvedValue({
      ...lead,
      analysisStatus: LeadAnalysisStatus.FAILED,
      analysisStartedAt: null,
    });

    leadsService = {
      findById: findByIdMock,
      completeAnalysis: completeAnalysisMock,
      failAnalysis: failAnalysisMock,
    } as unknown as LeadsService;

    aiAnalyzeMock.mockResolvedValue(aiResult);

    aiService = {
      analyze: aiAnalyzeMock,
    } as unknown as AiService;

    createAnalysisMock.mockResolvedValue(completedAnalysis);
    findByLeadIdMock.mockResolvedValue([]);

    analysisRepository = {
      create: createAnalysisMock,
      findByLeadId: findByLeadIdMock,
    } as unknown as LeadAnalysisRepository;

    configGetMock.mockReturnValue('gemini-test-model');

    configService = {
      get: configGetMock,
    } as unknown as ConfigService;

    notifyHotLeadMock.mockResolvedValue(undefined);

    notificationsService = {
      notifyHotLead: notifyHotLeadMock,
    } as unknown as NotificationsService;

    service = new AnalysisService(
      dataSource,
      leadsService,
      aiService,
      analysisRepository,
      configService,
      notificationsService,
    );
  });

  describe('analyzeLead', () => {
    it('should persist a completed analysis when AI succeeds', async () => {
      await expect(service.analyzeLead(lead.id)).resolves.toEqual(
        completedAnalysis,
      );

      expect(findByIdMock).toHaveBeenCalledWith(lead.id);

      expect(aiAnalyzeMock).toHaveBeenCalledWith({
        name: lead.name,
        company: lead.company,
        message: lead.message,
      });

      expect(createAnalysisMock).toHaveBeenCalledWith(
        expect.objectContaining({
          leadId: lead.id,
          category: LeadCategory.HOT,
          status: AnalysisStatus.COMPLETED,
          error: null,
        }),
        manager,
      );

      expect(completeAnalysisMock).toHaveBeenCalledWith(
        lead.id,
        LeadCategory.HOT,
        manager,
      );

      expect(notifyHotLeadMock).toHaveBeenCalledWith({
        leadId: lead.id,
        name: lead.name,
        email: lead.email,
        company: lead.company,
        summary: aiResult.summary,
        recommendedAction: aiResult.recommendedAction,
      });

      expect(transaction).toHaveBeenCalledTimes(1);
    });

    it('should persist a failed analysis when AI fails', async () => {
      aiAnalyzeMock.mockRejectedValue(new Error('Gemini provider unavailable'));

      const failedAnalysis = {
        ...completedAnalysis,
        category: null,
        summary: null,
        recommendedAction: null,
        reasoning: null,
        status: AnalysisStatus.FAILED,
        error: 'AI analysis failed. Please try again.',
      };

      createAnalysisMock.mockResolvedValue(failedAnalysis);

      await expect(service.analyzeLead(lead.id)).resolves.toEqual(
        failedAnalysis,
      );

      expect(createAnalysisMock).toHaveBeenCalledWith(
        expect.objectContaining({
          leadId: lead.id,
          category: null,
          summary: null,
          recommendedAction: null,
          reasoning: null,
          status: AnalysisStatus.FAILED,
          error: 'AI analysis failed. Please try again.',
        }),
        manager,
      );

      expect(failAnalysisMock).toHaveBeenCalledWith(lead.id, manager);

      expect(completeAnalysisMock).not.toHaveBeenCalled();
      expect(notifyHotLeadMock).not.toHaveBeenCalled();
    });

    it('should not overwrite the previous category when AI fails', async () => {
      aiAnalyzeMock.mockRejectedValue(new Error('AI request failed'));

      await service.analyzeLead(lead.id);

      expect(failAnalysisMock).toHaveBeenCalledWith(lead.id, manager);

      expect(completeAnalysisMock).not.toHaveBeenCalled();

      expect(lead.category).toBe(LeadCategory.WARM);
    });

    it('should propagate database errors instead of treating them as AI failures', async () => {
      const databaseError = new Error('Database transaction failed');

      createAnalysisMock.mockRejectedValue(databaseError);

      await expect(service.analyzeLead(lead.id)).rejects.toBe(databaseError);

      expect(failAnalysisMock).not.toHaveBeenCalled();
    });

    it('should stop execution when the lead does not exist', async () => {
      const notFoundError = new Error('Lead not found');

      findByIdMock.mockRejectedValue(notFoundError);

      await expect(service.analyzeLead(lead.id)).rejects.toBe(notFoundError);

      expect(aiAnalyzeMock).not.toHaveBeenCalled();
      expect(createAnalysisMock).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
    });

    it('should use the configured AI model in the analysis record', async () => {
      await service.analyzeLead(lead.id);

      expect(configGetMock).toHaveBeenCalledWith('AI_MODEL');

      expect(createAnalysisMock).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gemini-test-model',
        }),
        manager,
      );
    });

    it('should preserve a successful analysis when notification delivery fails', async () => {
      notifyHotLeadMock.mockRejectedValue(
        new Error('Notification provider unavailable'),
      );

      await expect(service.analyzeLead(lead.id)).resolves.toEqual(
        completedAnalysis,
      );

      expect(createAnalysisMock).toHaveBeenCalledTimes(1);
      expect(completeAnalysisMock).toHaveBeenCalledTimes(1);
      expect(notifyHotLeadMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('findHistory', () => {
    it('should verify the lead exists before retrieving its analysis history', async () => {
      await expect(service.findHistory(lead.id)).resolves.toEqual([]);

      expect(findByIdMock).toHaveBeenCalledWith(lead.id);
      expect(findByLeadIdMock).toHaveBeenCalledWith(lead.id);
    });
  });
});
