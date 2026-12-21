import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;
  let dataSource: jest.Mocked<Pick<DataSource, 'query'>>;

  beforeEach(() => {
    dataSource = {
      query: jest.fn(),
    };

    service = new HealthService(dataSource as unknown as DataSource);
  });

  describe('check', () => {
    it('should return healthy status when database is reachable', async () => {
      dataSource.query.mockResolvedValue([{ '?column?': 1 }]);

      const result = await service.check();

      expect(result.status).toBe('ok');
      expect(result.database).toBe('connected');
      expect(result.timestamp).toBeDefined();
      expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    });

    it('should throw ServiceUnavailableException when database is unreachable', async () => {
      dataSource.query.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.check()).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );

      expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    });
  });
});
