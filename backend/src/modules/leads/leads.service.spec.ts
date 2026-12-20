
import {
  ConflictException,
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
import { LEAD_ANALYSIS_REQUESTED } from './events/lead.events';
import { LeadsService } from './leads.service';
import { LeadRepository } from './repositories/lead.repository';

describe('LeadsService', () => {
  let service: LeadsService;
  let leadRepository: jest.Mocked<LeadRepository>;
  let dataSource: jest.Mocked<DataSource>;
  let eventEmitter: jest.Mocked<EventEmitter2>;

  const lead: Lead = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'John Smith',
    email: 'john@example.com',
    phone: null,
    company: 'Acme',
    message: 'Interested in the product',
    status: LeadStatus.NEW,
    analysisStatus: LeadAnalysisStatus.COMPLETED,
    analysisStartedAt: null,
    category: LeadCategory.WARM,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    leadRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByIdForUpdate: jest.fn(),
      findMany: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      claimAnalysis: jest.fn(),
    } as unknown as jest.Mocked<LeadRepository>;

    dataSource = {
      transaction: jest.fn(
        async (callback: (manager: EntityManager) => Promise<unknown>) =>
          callback({} as EntityManager),
      ),
    } as unknown as jest.Mocked<DataSource>;

    eventEmitter = {
      emit: jest.fn(),
    } as unknown as jest.Mocked<EventEmitter2>;

    service = new LeadsService(
      leadRepository,
      dataSource,
      eventEmitter,
    );
  });

  describe('create', () => {
    it('should normalize email and create a PENDING lead', async () => {
      const createdLead = {
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: new Date(),
      };

      leadRepository.create.mockResolvedValue(createdLead);

      const result = await service.create({
        name: ' John Smith ',
        email: ' JOHN@EXAMPLE.COM ',
        message: ' Interested in the product ',
      });

      expect(leadRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John Smith',
          email: 'john@example.com',
          message: 'Interested in the product',
          analysisStatus: LeadAnalysisStatus.PENDING,
          analysisStartedAt: expect.any(Date),
        }),
      );

      expect(result).toEqual(createdLead);

      expect(eventEmitter.emit).toHaveBeenCalledWith(
        LEAD_ANALYSIS_REQUESTED,
        { leadId: createdLead.id },
      );
    });

    it('should convert duplicate email errors into ConflictException', async () => {
      const driverError = Object.assign(
        new Error('Duplicate email'),
        {
          code: '23505',
          constraint: 'UQ_leads_email_lower',
        },
      );

      const databaseError = new QueryFailedError(
        'INSERT INTO leads',
        [],
        driverError,
      );

      leadRepository.create.mockRejectedValue(databaseError);

      await expect(
        service.create({
          name: 'John Smith',
          email: 'john@example.com',
          message: 'Interested',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return the requested lead', async () => {
      leadRepository.findById.mockResolvedValue(lead);

      await expect(
        service.findById(lead.id),
      ).resolves.toEqual(lead);
    });

    it('should throw NotFoundException when the lead does not exist', async () => {
      leadRepository.findById.mockResolvedValue(null);

      await expect(
        service.findById(lead.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('should request re-analysis when the message changes', async () => {
      leadRepository.findByIdForUpdate.mockResolvedValue({ ...lead });

      leadRepository.save.mockImplementation(
        async (updatedLead) => updatedLead,
      );

      const result = await service.update(lead.id, {
        message: 'We need an enterprise plan',
      });

      expect(result.message).toBe('We need an enterprise plan');
      expect(result.analysisStatus).toBe(LeadAnalysisStatus.PENDING);
      expect(result.analysisStartedAt).toBeInstanceOf(Date);

      expect(eventEmitter.emit).toHaveBeenCalledWith(
        LEAD_ANALYSIS_REQUESTED,
        { leadId: lead.id },
      );
    });

    it('should not request re-analysis when only phone changes', async () => {
      leadRepository.findByIdForUpdate.mockResolvedValue({ ...lead });

      leadRepository.save.mockImplementation(
        async (updatedLead) => updatedLead,
      );

      const result = await service.update(lead.id, {
        phone: '+8801712345678',
      });

      expect(result.phone).toBe('+8801712345678');
      expect(result.analysisStatus).toBe(LeadAnalysisStatus.COMPLETED);
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should not request a second analysis when analysis is already pending', async () => {
      const pendingLead = {
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: new Date(),
      };

      leadRepository.findByIdForUpdate.mockResolvedValue(pendingLead);

      leadRepository.save.mockImplementation(
        async (updatedLead) => updatedLead,
      );

      await service.update(lead.id, {
        message: 'Updated while analysis is pending',
      });

      expect(eventEmitter.emit).not.toHaveBeenCalled();
      expect(leadRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when updating a missing lead', async () => {
      leadRepository.findByIdForUpdate.mockResolvedValue(null);

      await expect(
        service.update(lead.id, { name: 'Updated name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('should update the lead status without emitting an analysis event', async () => {
      leadRepository.findByIdForUpdate.mockResolvedValue({ ...lead });

      leadRepository.save.mockImplementation(
        async (updatedLead) => updatedLead,
      );

      const result = await service.updateStatus(
        lead.id,
        LeadStatus.CONTACTED,
      );

      expect(result.status).toBe(LeadStatus.CONTACTED);
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete an existing lead', async () => {
      leadRepository.delete.mockResolvedValue(true);

      await expect(
        service.remove(lead.id),
      ).resolves.toBeUndefined();
    });

    it('should throw NotFoundException when deleting a missing lead', async () => {
      leadRepository.delete.mockResolvedValue(false);

      await expect(
        service.remove(lead.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('claimAnalysis', () => {
    it('should return the lead when the analysis claim succeeds', async () => {
      leadRepository.claimAnalysis.mockResolvedValue(lead);

      await expect(
        service.claimAnalysis(lead.id),
      ).resolves.toEqual(lead);
    });

    it('should throw ConflictException when analysis is already pending', async () => {
      leadRepository.claimAnalysis.mockResolvedValue(null);
      leadRepository.findById.mockResolvedValue(lead);

      await expect(
        service.claimAnalysis(lead.id),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('should throw NotFoundException when claiming analysis for a missing lead', async () => {
      leadRepository.claimAnalysis.mockResolvedValue(null);
      leadRepository.findById.mockResolvedValue(null);

      await expect(
        service.claimAnalysis(lead.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('requestAnalysis', () => {
    it('should claim analysis and emit an event after a successful claim', async () => {
      const claimedLead = {
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: new Date(),
      };

      leadRepository.claimAnalysis.mockResolvedValue(claimedLead);

      const result = await service.requestAnalysis(lead.id);

      expect(result).toEqual(claimedLead);

      expect(leadRepository.claimAnalysis).toHaveBeenCalledWith(
        lead.id,
      );

      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);

      expect(eventEmitter.emit).toHaveBeenCalledWith(
        LEAD_ANALYSIS_REQUESTED,
        { leadId: lead.id },
      );
    });

    it('should not emit an event when analysis is already pending', async () => {
      leadRepository.claimAnalysis.mockResolvedValue(null);

      leadRepository.findById.mockResolvedValue({
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
      });

      await expect(
        service.requestAnalysis(lead.id),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should not emit an event when the lead does not exist', async () => {
      leadRepository.claimAnalysis.mockResolvedValue(null);
      leadRepository.findById.mockResolvedValue(null);

      await expect(
        service.requestAnalysis(lead.id),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should not emit an event when the atomic claim fails', async () => {
      const databaseError = new Error(
        'Database connection failed',
      );

      leadRepository.claimAnalysis.mockRejectedValue(databaseError);

      await expect(
        service.requestAnalysis(lead.id),
      ).rejects.toThrow('Database connection failed');

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });
});
