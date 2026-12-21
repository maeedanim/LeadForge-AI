import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

import { AiService } from '../ai/ai.service';
import { AiAnalysisResult } from '../ai/interfaces/ai-analysis-result.interface';
import { Lead } from '../../entities/lead.entity';
import { LeadCategory } from '../leads/enums/lead.enums';
import { LeadsService } from '../leads/leads.service';
import { NotificationsService } from '../notifications/services/notifications.service';
import { AiLeadCategory } from '../ai/enums/ai-lead-category.enum';
import { LeadAnalysis } from '../../entities/lead-analysis.entity';
import { AnalysisStatus } from './enums/analysis-status.enum';
import {
  CreateLeadAnalysisRecord,
  LeadAnalysisRepository,
} from './repositories/lead-analysis.repository';

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);
  private readonly provider = 'gemini';

  constructor(
    private readonly dataSource: DataSource,
    private readonly leadsService: LeadsService,
    private readonly aiService: AiService,
    private readonly analysisRepository: LeadAnalysisRepository,
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async analyzeLead(leadId: string): Promise<LeadAnalysis> {
    const lead = await this.leadsService.findById(leadId);

    let result: AiAnalysisResult;

    try {
      result = await this.aiService.analyze({
        name: lead.name,
        company: lead.company,
        message: lead.message,
      });
    } catch {
      return this.persistFailedAnalysis(lead.id);
    }

    return this.persistSuccessfulAnalysis(lead, result);
  }

  async findHistory(leadId: string): Promise<LeadAnalysis[]> {
    await this.leadsService.findById(leadId);

    return this.analysisRepository.findByLeadId(leadId);
  }

  private async persistSuccessfulAnalysis(
    lead: Lead,
    result: AiAnalysisResult,
  ): Promise<LeadAnalysis> {
    const category = this.mapCategory(result.category);

    const record: CreateLeadAnalysisRecord = {
      leadId: lead.id,
      category,
      summary: result.summary,
      recommendedAction: result.recommendedAction,
      reasoning: result.reasoning,
      provider: this.provider,
      model: this.getModel(),
      status: AnalysisStatus.COMPLETED,
      error: null,
    };

    // First, persist the successful analysis and update the lead.
    const analysis = await this.dataSource.transaction(async (manager) => {
      const createdAnalysis = await this.analysisRepository.create(
        record,
        manager,
      );

      await this.leadsService.completeAnalysis(lead.id, category, manager);

      return createdAnalysis;
    });

    // The transaction has committed at this point.
    // Notification failure must not invalidate the successful analysis.
    if (category === LeadCategory.HOT) {
      try {
        await this.notificationsService.notifyHotLead({
          leadId: lead.id,
          name: lead.name,
          email: lead.email,
          company: lead.company,
          summary: result.summary,
          recommendedAction: result.recommendedAction,
        });
      } catch {
        this.logger.warn(
          `HOT-lead notification could not be processed for lead ${lead.id}.`,
        );
      }
    }

    return analysis;
  }

  private async persistFailedAnalysis(leadId: string): Promise<LeadAnalysis> {
    const record: CreateLeadAnalysisRecord = {
      leadId,
      category: null,
      summary: null,
      recommendedAction: null,
      reasoning: null,
      provider: this.provider,
      model: this.getModel(),
      status: AnalysisStatus.FAILED,
      error: 'AI analysis failed. Please try again.',
    };

    return this.dataSource.transaction(async (manager) => {
      const analysis = await this.analysisRepository.create(record, manager);

      await this.leadsService.failAnalysis(leadId, manager);

      return analysis;
    });
  }

  private mapCategory(category: AiAnalysisResult['category']): LeadCategory {
    switch (category) {
      case AiLeadCategory.HOT:
        return LeadCategory.HOT;

      case AiLeadCategory.WARM:
        return LeadCategory.WARM;

      case AiLeadCategory.COLD:
        return LeadCategory.COLD;

      default:
        throw new Error(`Unsupported AI category: ${String(category)}`);
    }
  }

  private getModel(): string {
    return this.configService.get<string>('AI_MODEL') ?? 'unknown';
  }
}
