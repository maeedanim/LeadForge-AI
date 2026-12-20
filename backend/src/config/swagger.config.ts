
import { DocumentBuilder } from '@nestjs/swagger';

export const swaggerConfig = new DocumentBuilder()
  .setTitle('LeadForge-AI API')
  .setDescription(
    'AI-powered lead management and analysis API.',
  )
  .setVersion('1.0.0')
  .build();
