import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, EntityManager, QueryFailedError } from 'typeorm';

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

  let createMock: jest.MockedFunction<LeadRepository['create']>;
  let findByIdMock: jest.MockedFunction<LeadRepository['findById']>;
  let findByIdForUpdateMock: jest.MockedFunction<
    LeadRepository['findByIdForUpdate']
  >;
  let saveMock: jest.MockedFunction<LeadRepository['save']>;
  let deleteMock: jest.MockedFunction<LeadRepository['delete']>;
  let claimAnalysisMock: jest.MockedFunction<LeadRepository['claimAnalysis']>;
  let emitMock: jest.MockedFunction<EventEmitter2['emit']>;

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
    createMock = jest.fn();
    findByIdMock = jest.fn();
    findByIdForUpdateMock = jest.fn();
    saveMock = jest.fn();
    deleteMock = jest.fn();
    claimAnalysisMock = jest.fn();
    emitMock = jest.fn();

    leadRepository = {
      create: createMock,
      findById: findByIdMock,
      findByIdForUpdate: findByIdForUpdateMock,
      findMany: jest.fn(),
      save: saveMock,
      delete: deleteMock,
      claimAnalysis: claimAnalysisMock,
    } as unknown as jest.Mocked<LeadRepository>;

    const transactionMock = jest.fn(
      (callback: (manager: EntityManager) => Promise<unknown>) =>
        callback({} as EntityManager),
    );

    dataSource = {
      transaction: transactionMock,
    } as unknown as jest.Mocked<DataSource>;

    eventEmitter = {
      emit: emitMock,
    } as unknown as jest.Mocked<EventEmitter2>;

    service = new LeadsService(leadRepository, dataSource, eventEmitter);
  });

  describe('create', () => {
    it('should normalize email and create a PENDING lead', async () => {
      const createdLead = {
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: new Date(),
      };

      createMock.mockResolvedValue(createdLead);

      const result = await service.create({
        name: ' John Smith ',
        email: ' JOHN@EXAMPLE.COM ',
        message: ' Interested in the product ',
      });

      expect(createMock).toHaveBeenCalledTimes(1);

      const createArguments = createMock.mock.calls[0]?.[0];

      expect(createArguments).toBeDefined();

      if (!createArguments) {
        throw new Error('LeadRepository.create was not called with arguments');
      }

      expect(createArguments).toEqual(
        expect.objectContaining({
          name: 'John Smith',
          email: 'john@example.com',
          message: 'Interested in the product',
          analysisStatus: LeadAnalysisStatus.PENDING,
        }),
      );

      expect(createArguments.analysisStartedAt).toBeInstanceOf(Date);

      expect(result).toEqual(createdLead);

      expect(emitMock).toHaveBeenCalledWith(LEAD_ANALYSIS_REQUESTED, {
        leadId: createdLead.id,
      });
    });

    it('should convert duplicate email errors into ConflictException', async () => {
      const driverError = Object.assign(new Error('Duplicate email'), {
        code: '23505',
        constraint: 'UQ_leads_email_lower',
      });

      const databaseError = new QueryFailedError(
        'INSERT INTO leads',
        [],
        driverError,
      );

      createMock.mockRejectedValue(databaseError);

      await expect(
        service.create({
          name: 'John Smith',
          email: 'john@example.com',
          message: 'Interested',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(emitMock).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return the requested lead', async () => {
      findByIdMock.mockResolvedValue(lead);

      await expect(service.findById(lead.id)).resolves.toEqual(lead);
    });

    it('should throw NotFoundException when the lead does not exist', async () => {
      findByIdMock.mockResolvedValue(null);

      await expect(service.findById(lead.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should request re-analysis when the message changes', async () => {
      findByIdForUpdateMock.mockResolvedValue({ ...lead });
      saveMock.mockImplementation((updatedLead) =>
        Promise.resolve(updatedLead),
      );

      const result = await service.update(lead.id, {
        message: 'We need an enterprise plan',
      });

      expect(result.message).toBe('We need an enterprise plan');
      expect(result.analysisStatus).toBe(LeadAnalysisStatus.PENDING);
      expect(result.analysisStartedAt).toBeInstanceOf(Date);

      expect(emitMock).toHaveBeenCalledWith(LEAD_ANALYSIS_REQUESTED, {
        leadId: lead.id,
      });
    });

    it('should not request re-analysis when only phone changes', async () => {
      findByIdForUpdateMock.mockResolvedValue({ ...lead });
      saveMock.mockImplementation((updatedLead) =>
        Promise.resolve(updatedLead),
      );

      const result = await service.update(lead.id, {
        phone: '+8801712345678',
      });

      expect(result.phone).toBe('+8801712345678');
      expect(result.analysisStatus).toBe(LeadAnalysisStatus.COMPLETED);
      expect(emitMock).not.toHaveBeenCalled();
    });

    it('should not request a second analysis when analysis is already pending', async () => {
      const pendingLead = {
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: new Date(),
      };

      findByIdForUpdateMock.mockResolvedValue(pendingLead);
      saveMock.mockImplementation((updatedLead) =>
        Promise.resolve(updatedLead),
      );

      await service.update(lead.id, {
        message: 'Updated while analysis is pending',
      });

      expect(emitMock).not.toHaveBeenCalled();
      expect(saveMock).toHaveBeenCalled();
    });

    it('should throw NotFoundException when updating a missing lead', async () => {
      findByIdForUpdateMock.mockResolvedValue(null);

      await expect(
        service.update(lead.id, { name: 'Updated name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('should update the lead status without emitting an analysis event', async () => {
      findByIdForUpdateMock.mockResolvedValue({ ...lead });
      saveMock.mockImplementation((updatedLead) =>
        Promise.resolve(updatedLead),
      );

      const result = await service.updateStatus(lead.id, LeadStatus.CONTACTED);

      expect(result.status).toBe(LeadStatus.CONTACTED);
      expect(emitMock).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete an existing lead', async () => {
      deleteMock.mockResolvedValue(true);

      await expect(service.remove(lead.id)).resolves.toBeUndefined();
    });

    it('should throw NotFoundException when deleting a missing lead', async () => {
      deleteMock.mockResolvedValue(false);

      await expect(service.remove(lead.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('claimAnalysis', () => {
    it('should return the lead when the analysis claim succeeds', async () => {
      claimAnalysisMock.mockResolvedValue(lead);

      await expect(service.claimAnalysis(lead.id)).resolves.toEqual(lead);
    });

    it('should throw ConflictException when analysis is already pending', async () => {
      claimAnalysisMock.mockResolvedValue(null);
      findByIdMock.mockResolvedValue(lead);

      await expect(service.claimAnalysis(lead.id)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('should throw NotFoundException when claiming analysis for a missing lead', async () => {
      claimAnalysisMock.mockResolvedValue(null);
      findByIdMock.mockResolvedValue(null);

      await expect(service.claimAnalysis(lead.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('requestAnalysis', () => {
    it('should claim analysis and emit an event after a successful claim', async () => {
      const claimedLead = {
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
        analysisStartedAt: new Date(),
      };

      claimAnalysisMock.mockResolvedValue(claimedLead);

      const result = await service.requestAnalysis(lead.id);

      expect(result).toEqual(claimedLead);
      expect(claimAnalysisMock).toHaveBeenCalledWith(lead.id);
      expect(emitMock).toHaveBeenCalledTimes(1);

      expect(emitMock).toHaveBeenCalledWith(LEAD_ANALYSIS_REQUESTED, {
        leadId: lead.id,
      });
    });

    it('should not emit an event when analysis is already pending', async () => {
      claimAnalysisMock.mockResolvedValue(null);
      findByIdMock.mockResolvedValue({
        ...lead,
        analysisStatus: LeadAnalysisStatus.PENDING,
      });

      await expect(service.requestAnalysis(lead.id)).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(emitMock).not.toHaveBeenCalled();
    });

    it('should not emit an event when the lead does not exist', async () => {
      claimAnalysisMock.mockResolvedValue(null);
      findByIdMock.mockResolvedValue(null);

      await expect(service.requestAnalysis(lead.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(emitMock).not.toHaveBeenCalled();
    });

    it('should not emit an event when the atomic claim fails', async () => {
      const databaseError = new Error('Database connection failed');

      claimAnalysisMock.mockRejectedValue(databaseError);

      await expect(service.requestAnalysis(lead.id)).rejects.toThrow(
        'Database connection failed',
      );

      expect(emitMock).not.toHaveBeenCalled();
    });
  });
});
