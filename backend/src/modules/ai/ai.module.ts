import { Module } from '@nestjs/common';

import { AI_PROVIDER } from './constants/ai.constants';
import { AiService } from './ai.service';
import { GeminiProvider } from './providers/gemini.provider';

@Module({
  providers: [
    AiService,
    GeminiProvider,
    {
      provide: AI_PROVIDER,
      useExisting: GeminiProvider,
    },
  ],
  exports: [AiService],
})
export class AiModule {}
