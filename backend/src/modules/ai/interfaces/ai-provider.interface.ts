
import { AiAnalysisInput } from './ai-analysis-input.interface';
import { AiAnalysisResult } from './ai-analysis-result.interface';

export interface AiProvider {
  analyze(input: AiAnalysisInput): Promise<AiAnalysisResult>;
}
