import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { AiLeadCategory } from '../enums/ai-lead-category.enum';

export class AiAnalysisResponseDto {
  @IsEnum(AiLeadCategory)
  category!: AiLeadCategory;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  summary!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  recommendedAction!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reasoning!: string;
}
