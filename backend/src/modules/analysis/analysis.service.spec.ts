
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';

import { AiService } from '../ai/ai.service';
import { AiLeadCategory } from '../ai/enums/ai-lead-category.enum';
import { AiAnalysisResult } from '../ai/interfaces/ai-analysis-result.interface';
import { Lead } from '../../entities/lead.entity';
import {
  LeadAnalysisStatus,
  LeadCategory,
  LeadStatus,
} from '../leads/enums/lead.enums';
import { LeadsService } from '../leads/leads.service';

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

  let transaction: jest.Mock;
  let manager: EntityManager;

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
    manager = {} as EntityManager;

    transaction = jest.fn(
      async (
        callback: (manager: EntityManager) => Promise<unknown>,
      ) => callback(manager),
    );

    dataSource = {
      transaction,
    } as unknown as DataSource;

    leadsService = {
      findById: jest.fn().mockResolvedValue(lead),
      completeAnalysis: jest.fn().mockResolvedValue({
        ...lead,
        category: LeadCategory.HOT,
        analysisStatus: LeadAnalysisStatus.COMPLETED,
        analysisStartedAt: null,
      }),
      failAnalysis: jest.fn().mockResolvedValue({
        ...lead,
        analysisStatus: LeadAnalysisStatus.FAILED,
        analysisStartedAt: null,
      }),
    } as unknown as LeadsService;

    aiService = {
      analyze: jest.fn().mockResolvedValue(aiResult),
    } as unknown as AiService;

    analysisRepository = {
      create: jest.fn().mockResolvedValue(completedAnalysis),
    } as unknown as LeadAnalysisRepository;

    configService = {
      get: jest.fn().mockReturnValue('gemini-test-model'),
    } as unknown as ConfigService;

    service = new AnalysisService(
      dataSource,
      leadsService,
      aiService,
      analysisRepository,
      configService,
    );
  });

  describe('analyzeLead', () => {
    it('should persist a completed analysis when AI succeeds', async () => {
      await expect(
        service.analyzeLead(lead.id),
      ).resolves.toEqual(completedAnalysis);

      expect(leadsService.findById).toHaveBeenCalledWith(lead.id);

      expect(aiService.analyze).toHaveBeenCalledWith({
        name: lead.name,
        company: lead.company,
        message: lead.message,
      });

      expect(analysisRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          leadId: lead.id,
          category: LeadCategory.HOT,
          status: AnalysisStatus.COMPLETED,
          error: null,
        }),
        manager,
      );

      expect(leadsService.completeAnalysis).toHaveBeenCalledWith(
        lead.id,
        LeadCategory.HOT,
        manager,
      );

      expect(transaction).toHaveBeenCalledTimes(1);
    });

    it('should persist a failed analysis when AI fails', async () => {
      (aiService.analyze as jest.Mock).mockRejectedValue(
        new Error('Gemini provider unavailable'),
      );

      const failedAnalysis = {
        ...completedAnalysis,
        category: null,
        summary: null,
        recommendedAction: null,
        reasoning: null,
        status: AnalysisStatus.FAILED,
        error: 'AI analysis failed. Please try again.',
      };

      (analysisRepository.create as jest.Mock).mockResolvedValue(
        failedAnalysis,
      );

      await expect(
        service.analyzeLead(lead.id),
      ).resolves.toEqual(failedAnalysis);

      expect(analysisRepository.create).toHaveBeenCalledWith(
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

      expect(leadsService.failAnalysis).toHaveBeenCalledWith(
        lead.id,
        manager,
      );

      expect(leadsService.completeAnalysis).not.toHaveBeenCalled();
    });

    it('should not overwrite the previous category when AI fails', async () => {
      (aiService.analyze as jest.Mock).mockRejectedValue(
        new Error('AI request failed'),
      );

      await service.analyzeLead(lead.id);

      expect(leadsService.failAnalysis).toHaveBeenCalledWith(
        lead.id,
        manager,
      );

      expect(leadsService.completeAnalysis).not.toHaveBeenCalled();

      expect(lead.category).toBe(LeadCategory.WARM);
    });

    it('should propagate database errors instead of treating them as AI failures', async () => {
      const databaseError = new Error('Database transaction failed');

      (analysisRepository.create as jest.Mock).mockRejectedValue(
        databaseError,
      );

      await expect(
        service.analyzeLead(lead.id),
      ).rejects.toBe(databaseError);

      expect(leadsService.failAnalysis).not.toHaveBeenCalled();
    });

    it('should stop execution when the lead does not exist', async () => {
      const notFoundError = new Error('Lead not found');

      (leadsService.findById as jest.Mock).mockRejectedValue(
        notFoundError,
      );

      await expect(
        service.analyzeLead(lead.id),
      ).rejects.toBe(notFoundError);

      expect(aiService.analyze).not.toHaveBeenCalled();
      expect(analysisRepository.create).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
    });

    it('should use the configured AI model in the analysis record', async () => {
      await service.analyzeLead(lead.id);

      expect(configService.get).toHaveBeenCalledWith('AI_MODEL');

      expect(analysisRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gemini-test-model',
        }),
        manager,
      );
    });
  });
});
