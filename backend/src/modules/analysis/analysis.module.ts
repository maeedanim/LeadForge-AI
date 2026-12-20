
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module';
import { AiModule } from '../ai/ai.module';
import { LeadsModule } from '../leads/leads.module';
import { AnalysisController } from '../../modules/analysis/analysis.controller';
import { LeadAnalysis } from '../../entities/lead-analysis.entity';
import { AnalysisListener } from './listeners/analysis.listener';
import { LeadAnalysisRepository } from './repositories/lead-analysis.repository';
import { AnalysisService } from './analysis.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([LeadAnalysis]),
    LeadsModule,
    NotificationsModule,
    AiModule,
  ],
  providers: [
    LeadAnalysisRepository,
    AnalysisService,
    AnalysisListener,
  ],
    controllers: [AnalysisController],
  exports: [AnalysisService],
})
export class AnalysisModule {}
