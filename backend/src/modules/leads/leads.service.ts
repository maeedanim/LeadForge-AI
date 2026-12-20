import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
} from 'typeorm';

import { Lead } from '../../entities/lead.entity';
import {
  LeadAnalysisStatus,
  LeadCategory,
  LeadStatus,
} from './enums/lead.enums';
import {
  LEAD_ANALYSIS_REQUESTED,
  LeadAnalysisRequestedEvent,
} from './events/lead.events';
import {
  CreateLeadRecord,
  FindLeadsOptions,
  LeadRepository,
} from './repositories/lead.repository';

export interface CreateLeadInput {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  message: string;
}

export interface UpdateLeadInput {
  name?: string;
  email?: string;
  phone?: string | null;
  company?: string | null;
  message?: string;
}

export interface ListLeadsInput {
  page: number;
  limit: number;
  status?: LeadStatus;
  category?: LeadCategory;
  search?: string;
}

@Injectable()
export class LeadsService {
  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(input: CreateLeadInput): Promise<Lead> {
    const data: CreateLeadRecord = {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || null,
      company: input.company?.trim() || null,
      message: input.message.trim(),
      analysisStatus: LeadAnalysisStatus.PENDING,
      analysisStartedAt: new Date(),
    };

    let lead: Lead;

    try {
      lead = await this.leadRepository.create(data);
    } catch (error: unknown) {
      this.handleDatabaseError(error);
    }

    this.emitAnalysisRequested(lead.id);

    return lead;
  }

  async findAll(input: ListLeadsInput): Promise<{
    data: Lead[];
    total: number;
    page: number;
    limit: number;
  }> {
    const options: FindLeadsOptions = {
      page: input.page,
      limit: input.limit,
      status: input.status,
      category: input.category,
      search: input.search?.trim() || undefined,
    };

    const [data, total] = await this.leadRepository.findMany(options);

    return {
      data,
      total,
      page: input.page,
      limit: input.limit,
    };
  }

  async findById(id: string): Promise<Lead> {
    const lead = await this.leadRepository.findById(id);

    if (!lead) {
      throw new NotFoundException(`Lead with ID ${id} was not found`);
    }

    return lead;
  }

  async update(id: string, input: UpdateLeadInput): Promise<Lead> {
    let shouldEmitAnalysisEvent = false;

    let updatedLead: Lead;

    try {
      updatedLead = await this.dataSource.transaction(async (manager) => {
        const lead = await this.leadRepository.findByIdForUpdate(id, manager);

        if (!lead) {
          throw new NotFoundException(`Lead with ID ${id} was not found`);
        }

        const aiRelevantFieldsChanged =
          (input.name !== undefined && input.name.trim() !== lead.name) ||
          (input.company !== undefined &&
            (input.company?.trim() || null) !== lead.company) ||
          (input.message !== undefined &&
            input.message.trim() !== lead.message);

        if (input.name !== undefined) {
          lead.name = input.name.trim();
        }

        if (input.email !== undefined) {
          lead.email = input.email.trim().toLowerCase();
        }

        if (input.phone !== undefined) {
          lead.phone = input.phone?.trim() || null;
        }

        if (input.company !== undefined) {
          lead.company = input.company?.trim() || null;
        }

        if (input.message !== undefined) {
          lead.message = input.message.trim();
        }

        if (
          aiRelevantFieldsChanged &&
          lead.analysisStatus !== LeadAnalysisStatus.PENDING
        ) {
          lead.analysisStatus = LeadAnalysisStatus.PENDING;
          lead.analysisStartedAt = new Date();
          shouldEmitAnalysisEvent = true;
        }

        return this.leadRepository.save(lead, manager);
      });
    } catch (error: unknown) {
      this.handleDatabaseError(error);
    }

    if (shouldEmitAnalysisEvent) {
      this.emitAnalysisRequested(updatedLead.id);
    }

    return updatedLead;
  }

  async updateStatus(id: string, status: LeadStatus): Promise<Lead> {
    return this.dataSource.transaction(async (manager) => {
      const lead = await this.leadRepository.findByIdForUpdate(id, manager);

      if (!lead) {
        throw new NotFoundException(`Lead with ID ${id} was not found`);
      }

      lead.status = status;

      return this.leadRepository.save(lead, manager);
    });
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.leadRepository.delete(id);

    if (!deleted) {
      throw new NotFoundException(`Lead with ID ${id} was not found`);
    }
  }

  async claimAnalysis(id: string): Promise<Lead> {
    const claimedLead = await this.leadRepository.claimAnalysis(id);

    if (claimedLead) {
      return claimedLead;
    }

    const existingLead = await this.leadRepository.findById(id);

    if (!existingLead) {
      throw new NotFoundException(`Lead with ID ${id} was not found`);
    }

    throw new ConflictException(
      'Analysis is already pending for this lead',
    );
  }


  async requestAnalysis(id: string): Promise<Lead> {
    const lead = await this.claimAnalysis(id);

    // Emit only after the atomic claim succeeds.
    this.emitAnalysisRequested(lead.id);

    return lead;
  }


  async completeAnalysis(
  id: string,
  category: LeadCategory,
  manager: EntityManager,
): Promise<Lead> {
  const lead = await this.leadRepository.findByIdForUpdate(
    id,
    manager,
  );

  if (!lead) {
    throw new NotFoundException(`Lead with ID ${id} was not found`);
  }

  lead.category = category;
  lead.analysisStatus = LeadAnalysisStatus.COMPLETED;
  lead.analysisStartedAt = null;

  return this.leadRepository.save(lead, manager);
}



async failAnalysis(
  id: string,
  manager: EntityManager,
): Promise<Lead> {
  const lead = await this.leadRepository.findByIdForUpdate(
    id,
    manager,
  );

  if (!lead) {
    throw new NotFoundException(`Lead with ID ${id} was not found`);
  }

  lead.analysisStatus = LeadAnalysisStatus.FAILED;
  lead.analysisStartedAt = null;

  return this.leadRepository.save(lead, manager);
}

  private emitAnalysisRequested(leadId: string): void {
    const event: LeadAnalysisRequestedEvent = { leadId };

    this.eventEmitter.emit(LEAD_ANALYSIS_REQUESTED, event);
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as {
        code?: string;
        constraint?: string;
      };

      if (
        driverError.code === '23505' &&
        driverError.constraint === 'UQ_leads_email_lower'
      ) {
        throw new ConflictException(
          'A lead with this email address already exists',
        );
      }
    }

    throw error;
  }
}