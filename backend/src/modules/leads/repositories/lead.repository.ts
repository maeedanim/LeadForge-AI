
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  EntityManager,
  Repository,
} from 'typeorm';

import { Lead } from '../../../entities/lead.entity';
import {
  LeadAnalysisStatus,
  LeadCategory,
  LeadStatus,
} from '../enums/lead.enums';

export interface CreateLeadRecord {
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
  analysisStatus: LeadAnalysisStatus;
  analysisStartedAt: Date | null;
}

export interface FindLeadsOptions {
  page: number;
  limit: number;
  status?: LeadStatus;
  category?: LeadCategory;
  search?: string;
}

@Injectable()
export class LeadRepository {
  constructor(
    @InjectRepository(Lead)
    private readonly repository: Repository<Lead>,
  ) {}

  private getRepository(manager?: EntityManager): Repository<Lead> {
    return manager
      ? manager.getRepository(Lead)
      : this.repository;
  }

  async create(
    data: CreateLeadRecord,
    manager?: EntityManager,
  ): Promise<Lead> {
    const repository = this.getRepository(manager);
    const lead = repository.create(data);

    return repository.save(lead);
  }

  async findById(
    id: string,
    manager?: EntityManager,
  ): Promise<Lead | null> {
    return this.getRepository(manager).findOne({
      where: { id },
    });
  }

  async findMany(
    options: FindLeadsOptions,
    manager?: EntityManager,
  ): Promise<[Lead[], number]> {
    const repository = this.getRepository(manager);

    const query = repository.createQueryBuilder('lead');

    if (options.status) {
      query.andWhere('lead.status = :status', {
        status: options.status,
      });
    }

    if (options.category) {
      query.andWhere('lead.category = :category', {
        category: options.category,
      });
    }

    if (options.search) {
      query.andWhere(
        `(
          lead.name ILIKE :search
          OR lead.email ILIKE :search
          OR lead.company ILIKE :search
        )`,
        {
          search: `%${options.search}%`,
        },
      );
    }

    query
      .orderBy('lead.createdAt', 'DESC')
      .skip((options.page - 1) * options.limit)
      .take(options.limit);

    return query.getManyAndCount();
  }

  async findByIdForUpdate(
  id: string,
  manager?: EntityManager,
): Promise<Lead | null> {
  return this.getRepository(manager)
    .createQueryBuilder('lead')
    .setLock('pessimistic_write')
    .where('lead.id = :id', { id })
    .getOne();
}

  async save(
    lead: Lead,
    manager?: EntityManager,
  ): Promise<Lead> {
    return this.getRepository(manager).save(lead);
  }

  async delete(
    id: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.getRepository(manager).delete(id);

    return (result.affected ?? 0) > 0;
  }

  async claimAnalysis(
    id: string,
    manager?: EntityManager,
  ): Promise<Lead | null> {
    const repository = this.getRepository(manager);

    const result = await repository
      .createQueryBuilder()
      .update(Lead)
      .set({
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('"id" = :id', { id })
      .andWhere('"analysisStatus" <> :pending', {
        pending: LeadAnalysisStatus.PENDING,
      })
      .returning(['id'])
      .execute();

    if (!result.affected) {
      return null;
    }

    return this.findById(id, manager);
  }
}
