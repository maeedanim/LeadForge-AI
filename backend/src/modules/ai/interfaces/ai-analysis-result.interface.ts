
import { AiLeadCategory } from '../enums/ai-lead-category.enum';

export interface AiAnalysisResult {
  category: AiLeadCategory;
  summary: string;
  recommendedAction: string;
  reasoning: string;
}
