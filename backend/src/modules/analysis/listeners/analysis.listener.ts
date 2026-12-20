
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { LEAD_ANALYSIS_REQUESTED } from '../../leads/events/lead.events';
import type { LeadAnalysisRequestedEvent } from '../../leads/events/lead.events';

import { AnalysisService } from '../analysis.service';

@Injectable()
export class AnalysisListener {
  private readonly logger = new Logger(AnalysisListener.name);

  constructor(
    private readonly analysisService: AnalysisService,
  ) {}

  @OnEvent(LEAD_ANALYSIS_REQUESTED)
  async handleLeadAnalysisRequested(
    event: LeadAnalysisRequestedEvent,
  ): Promise<void> {
    try {
      await this.analysisService.analyzeLead(event.leadId);
    } catch {
      this.logger.error(
        `Background analysis failed for lead ${event.leadId}.`,
      );
    }
  }
}
