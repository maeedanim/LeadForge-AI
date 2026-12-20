
import { Inject, Injectable } from '@nestjs/common';

import { AI_PROVIDER } from './constants/ai.constants';
import type { AiAnalysisInput } from './interfaces/ai-analysis-input.interface';
import type { AiAnalysisResult } from './interfaces/ai-analysis-result.interface';
import type { AiProvider } from './interfaces/ai-provider.interface';

@Injectable()
export class AiService {
  constructor(
    @Inject(AI_PROVIDER)
    private readonly aiProvider: AiProvider,
  ) {}

  async analyze(input: AiAnalysisInput): Promise<AiAnalysisResult> {
    return this.aiProvider.analyze(input);
  }
}
