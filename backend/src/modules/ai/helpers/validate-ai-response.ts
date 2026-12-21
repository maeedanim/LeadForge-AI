import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { AiAnalysisResponseDto } from '../dto/ai-analysis-response.dto';
import type { AiAnalysisResult } from '../interfaces/ai-analysis-result.interface';

export async function validateAiResponse(
  payload: unknown,
): Promise<AiAnalysisResult> {
  if (
    payload === null ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw new Error('AI response must be a JSON object.');
  }

  const response = plainToInstance(AiAnalysisResponseDto, payload, {
    enableImplicitConversion: false,
  });

  const errors = await validate(response, {
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    const invalidFields = errors.map((error) => error.property);

    throw new Error(
      `AI response validation failed for fields: ${invalidFields.join(', ')}.`,
    );
  }

  return {
    category: response.category,
    summary: response.summary,
    recommendedAction: response.recommendedAction,
    reasoning: response.reasoning,
  };
}
