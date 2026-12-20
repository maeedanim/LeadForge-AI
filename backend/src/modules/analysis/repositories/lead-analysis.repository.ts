
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { LeadAnalysis } from '../../../entities/lead-analysis.entity';
import { AnalysisStatus } from '../enums/analysis-status.enum';
import { LeadCategory } from '../../leads/enums/lead.enums';

export interface CreateLeadAnalysisRecord {
  leadId: string;
  category: LeadCategory | null;
  summary: string | null;
  recommendedAction: string | null;
  reasoning: string | null;
  provider: string;
  model: string;
  status: AnalysisStatus;
  error: string | null;
}

@Injectable()
export class LeadAnalysisRepository {
  constructor(
    @InjectRepository(LeadAnalysis)
    private readonly repository: Repository<LeadAnalysis>,
  ) {}

  private getRepository(manager?: EntityManager): Repository<LeadAnalysis> {
    return manager
      ? manager.getRepository(LeadAnalysis)
      : this.repository;
  }

  async create(
    data: CreateLeadAnalysisRecord,
    manager?: EntityManager,
  ): Promise<LeadAnalysis> {
    const repository = this.getRepository(manager);
    const analysis = repository.create(data);

    return repository.save(analysis);
  }

  async findByLeadId(
    leadId: string,
    manager?: EntityManager,
  ): Promise<LeadAnalysis[]> {
    return this.getRepository(manager).find({
      where: { leadId },
      order: { createdAt: 'DESC' },
    });
  }
}
