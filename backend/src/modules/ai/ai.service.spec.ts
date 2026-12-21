import { AiService } from './ai.service';

import { AiLeadCategory } from './enums/ai-lead-category.enum';
import type { AiAnalysisInput } from './interfaces/ai-analysis-input.interface';
import type { AiAnalysisResult } from './interfaces/ai-analysis-result.interface';
import type { AiProvider } from './interfaces/ai-provider.interface';

describe('AiService', () => {
  let service: AiService;
  let provider: jest.Mocked<AiProvider>;

  const analyzeMock: jest.MockedFunction<AiProvider['analyze']> = jest.fn<
    ReturnType<AiProvider['analyze']>,
    Parameters<AiProvider['analyze']>
  >();

  const input: AiAnalysisInput = {
    name: 'John Doe',
    company: 'Acme Technologies',
    message: 'We need an enterprise CRM solution urgently.',
  };

  const result: AiAnalysisResult = {
    category: AiLeadCategory.HOT,
    summary: 'Interested in an enterprise CRM solution.',
    recommendedAction: 'Schedule a sales call.',
    reasoning: 'The lead expressed a clear and urgent business need.',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    provider = {
      analyze: analyzeMock,
    };

    service = new AiService(provider);
  });

  describe('analyze', () => {
    it('should return the analysis result from the provider', async () => {
      analyzeMock.mockResolvedValue(result);

      await expect(service.analyze(input)).resolves.toEqual(result);
    });

    it('should pass the input unchanged to the provider', async () => {
      analyzeMock.mockResolvedValue(result);

      await service.analyze(input);

      expect(analyzeMock).toHaveBeenCalledTimes(1);
      expect(analyzeMock).toHaveBeenCalledWith(input);
    });

    it('should propagate provider errors to the caller', async () => {
      const error = new Error('AI provider unavailable.');

      analyzeMock.mockRejectedValue(error);

      await expect(service.analyze(input)).rejects.toBe(error);
    });
  });
});
